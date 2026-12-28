//! Definiciones desde Wikcionario, con caché local para que una palabra solo se pida una vez.
use crate::{App, util::*};
use axum::{Json, extract::{Path, Query, State}, http::StatusCode};
use rusqlite::{Connection, OptionalExtension, params};
use scraper::{ElementRef, Html, Node, Selector};
use serde::Deserialize;
use serde_json::{Value, json};

#[derive(Deserialize)]
pub struct Q { word: String, lang: Option<String> }

/// Texto plano de un nodo, sin los elementos indicados ni las llamadas a notas.
fn plain(el: ElementRef, skip: &[&str]) -> String {
    fn walk(el: ElementRef, skip: &[&str], out: &mut String) {
        for ch in el.children() {
            match ch.value() {
                Node::Text(t) => out.push_str(t),
                Node::Element(e) if !skip.contains(&e.name()) && !["style", "script"].contains(&e.name()) && e.attr("class").is_none_or(|c| !c.contains("reference")) => {
                    if let Some(x) = ElementRef::wrap(ch) { walk(x, skip, out) }
                }
                _ => {}
            }
        }
    }
    let mut s = String::new();
    walk(el, skip, &mut s);
    s.split_whitespace().collect::<Vec<_>>().join(" ").replace(" .", ".").replace(" ,", ",")
}
fn sel(s: &str) -> Selector { Selector::parse(s).expect("selector fijo") }

/// Devuelve los sentidos y, si la entrada es una forma flexionada ("corriendo"), la palabra base ("correr").
pub fn parse_es(html: &str) -> (Vec<Value>, Option<(usize, String)>, String) {
    let doc = Html::parse_fragment(html);
    let (mut senses, mut lemma, mut etym): (Vec<Value>, Option<(usize, String)>, String) = (vec![], None, String::new());
    let (mut in_es, mut pos, mut in_etym) = (false, String::new(), false);
    let (li, improper, a) = (sel("li"), sel(".definicion-impropia"), sel("a"));
    for el in doc.select(&sel("h2,h3,h4,h5,dl,p")) {
        let name = el.value().name();
        match name {
            "h2" => in_es = plain(el, &[]) == "Español",
            _ if !in_es => {}
            "h3" | "h4" | "h5" => { let t = plain(el, &[]); in_etym = t.starts_with("Etimología"); if !in_etym { pos = t } }
            "p" => if in_etym && etym.is_empty() { let t = plain(el, &[]); if !t.contains("incompleto") && t.len() < 400 { etym = t } },
            "dl" => {
                let mut num = false;
                for ch in el.children().filter_map(ElementRef::wrap) {
                    if ch.value().name() == "dt" { num = true; continue }
                    if ch.value().name() != "dd" { continue }
                    if num {
                        num = false;
                        let t = plain(ch, &["ul", "dl"]);
                        if t.is_empty() { continue }
                        if let Some(sp) = ch.select(&improper).next() && lemma.is_none() {
                            lemma = ch.select(&a).filter(|x| !x.ancestors().any(|n| n.id() == sp.id())).map(|x| plain(x, &[])).find(|x| !x.is_empty()).map(|x| (senses.len(), x));
                        }
                        senses.push(json!({ "pos": pos, "text": t }));
                    }
                    let Some(last) = senses.last_mut() else { continue };
                    for l in ch.select(&li) {
                        let t = plain(l, &["ul"]);
                        if let Some(x) = t.strip_prefix("Ejemplo:") { if last.get("example").is_none() { last["example"] = json!(x.trim()) } }
                        else if let Some((_, x)) = t.split_once(':').filter(|_| t.starts_with("Sinónimo")) { last["synonyms"] = json!(x.trim().trim_end_matches('.')) }
                    }
                }
            }
            _ => {}
        }
    }
    (senses, lemma, etym)
}

/// Respuesta REST de en.wiktionary, que cubre muchos idiomas con definiciones en inglés.
pub fn parse_rest(v: &Value, lang: &str) -> (Vec<Value>, Option<(usize, String)>) {
    let (mut senses, mut lemma): (Vec<Value>, _) = (vec![], None);
    let form = sel(".form-of-definition-link a, .form-of-definition-link");
    let strip = |h: &str| { let f = Html::parse_fragment(h); plain(f.root_element(), &["ol", "ul", "dl"]) };
    for g in v[lang].as_array().into_iter().flatten() {
        for d in g["definitions"].as_array().into_iter().flatten() {
            let h = d["definition"].as_str().unwrap_or("");
            let t = strip(h);
            if t.is_empty() { continue }
            if lemma.is_none() { lemma = Html::parse_fragment(h).select(&form).next().map(|x| plain(x, &[])).filter(|x| !x.is_empty()).map(|x| (senses.len(), x)) }
            let mut s = json!({ "pos": g["partOfSpeech"], "text": t });
            if let Some(e) = d["parsedExamples"][0]["example"].as_str().or(d["examples"][0].as_str()) { s["example"] = json!(strip(e)) }
            senses.push(s);
        }
    }
    (senses, lemma)
}

/// Sentidos, forma flexionada (posición del sentido y palabra base) y etimología.
type Entry = (Vec<Value>, Option<(usize, String)>, String);
async fn fetch(s: &App, word: &str, lang: &str) -> Res<Option<Entry>> {
    let down = |_| Error(StatusCode::BAD_GATEWAY, "El diccionario no responde. Inténtalo en un momento".into());
    if lang == "es" {
        let v: Value = s.0.http.get("https://es.wiktionary.org/w/api.php")
            .query(&[("action", "parse"), ("page", word), ("prop", "text"), ("format", "json"), ("formatversion", "2"), ("redirects", "1")])
            .send().await.map_err(down)?.error_for_status().map_err(down)?.json().await.map_err(down)?;
        return Ok(v["parse"]["text"].as_str().map(parse_es).filter(|e| !e.0.is_empty()));
    }
    let mut url = reqwest::Url::parse("https://en.wiktionary.org/api/rest_v1/page/definition/").map_err(|_| Error::internal())?;
    url.path_segments_mut().map_err(|_| Error::internal())?.pop_if_empty().push(word);
    let r = s.0.http.get(url).send().await.map_err(down)?;
    if r.status() == 404 { return Ok(None) }
    let v: Value = r.error_for_status().map_err(down)?.json().await.map_err(down)?;
    let (a, b) = parse_rest(&v, lang);
    Ok(Some((a, b, String::new())).filter(|e| !e.0.is_empty()))
}

pub async fn define(State(s): State<App>, _u: User, Query(q): Query<Q>) -> J {
    let raw: String = q.word.trim().chars().take(60).collect();
    if raw.is_empty() || raw.chars().any(|c| matches!(c, '/' | '#' | '|' | '<' | '>' | '[' | ']' | '{' | '}')) || !raw.chars().any(char::is_alphabetic) {
        return Err(Error::bad("Elige una palabra"));
    }
    let lang: String = q.lang.unwrap_or_default().to_lowercase().chars().take_while(|c| c.is_ascii_lowercase()).take(3).collect();
    let lang = if lang.is_empty() { "es".to_string() } else { lang };
    let (w, l) = (raw.clone(), lang.clone());
    let hit: Option<String> = s.db(move |c| Ok(c.query_row("SELECT body FROM dict WHERE word=? AND lang=? AND (body<>'null' OR fetched>?)", params![w, l, now() - 7 * 86_400_000], |r| r.get(0)).optional()?)).await?;
    let entry: Value = match hit.and_then(|h| serde_json::from_str(&h).ok()) {
        Some(v) => v,
        None => {
            let low = raw.to_lowercase();
            let mut found = fetch(&s, &low, &lang).await?.map(|e| (low.clone(), e));
            if found.is_none() && low != raw { found = fetch(&s, &raw, &lang).await?.map(|e| (raw.clone(), e)) }
            let v = match found {
                None => Value::Null,
                Some((word, (mut senses, lemma, mut etym))) => {
                    let mut out = json!({ "word": word, "lang": lang, "source": if lang == "es" { "Wikcionario" } else { "Wiktionary" } });
                    if let Some((at, l)) = lemma.filter(|(_, l)| *l != word) && let Ok(Some((base, _, e2))) = fetch(&s, &l, &lang).await {
                        // La forma concreta se explica en una línea y debajo va el significado de la palabra base.
                        out["form"] = senses[at]["text"].take();
                        out["lemma"] = json!(l);
                        senses = base;
                        if etym.is_empty() { etym = e2 }
                    }
                    senses.truncate(8);
                    out["senses"] = json!(senses);
                    out["etymology"] = json!(etym);
                    out
                }
            };
            let (body, w, l) = (v.to_string(), raw.clone(), lang.clone());
            s.db(move |c| { c.execute("INSERT OR REPLACE INTO dict VALUES(?,?,?,?)", params![w, l, body, now()])?; Ok(()) }).await?;
            v
        }
    };
    if entry.is_null() { return Err(Error::not_found(format!("No encontramos «{raw}» en el diccionario"))) }
    Ok(Json(entry))
}

pub fn words_json(c: &Connection, uid: &str) -> Res<Vec<Value>> {
    Ok(c.prepare("SELECT id,word,lang,definition,context,book_title,created FROM words WHERE user_id=? ORDER BY created DESC")?.query_map([uid], |r| Ok(json!({
        "id": r.get::<_, String>(0)?, "word": r.get::<_, String>(1)?, "lang": r.get::<_, String>(2)?, "definition": r.get::<_, String>(3)?,
        "context": r.get::<_, String>(4)?, "book_title": r.get::<_, String>(5)?, "created": r.get::<_, i64>(6)? })))?.collect::<Result<_, _>>()?)
}
pub async fn words(State(s): State<App>, u: User) -> J { s.db(move |c| Ok(Json(json!(words_json(c, &u.id)?)))).await }
pub async fn add_word(State(s): State<App>, u: User, Json(v): Json<Value>) -> J {
    let get = |k: &str, m: usize| text(&v, k, m).map(|x| x.unwrap_or_default());
    let (w, l, d, cx, b) = (get("word", 60)?, get("lang", 8)?, get("definition", 2000)?, get("context", 600)?, get("book_title", 300)?);
    if w.is_empty() { return Err(Error::bad("Falta la palabra")) }
    let id = u.id.clone();
    s.db(move |c| { c.execute("INSERT OR IGNORE INTO words VALUES(?,?,?,?,?,?,?,?)", params![random_id(12), id, w, l, d, cx, b, now()])?; Ok(()) }).await?;
    s.notify(vec![u.id], "words", &u.client, Value::Null);
    Ok(Json(json!({})))
}
pub async fn del_word(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    let me = u.id.clone();
    s.db(move |c| { c.execute("DELETE FROM words WHERE id=? AND user_id=?", [id, me])?; Ok(()) }).await?;
    s.notify(vec![u.id], "words", &u.client, Value::Null);
    Ok(Json(json!({})))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn forma_verbal() {
        let (s, l, _) = parse_es(r#"<h2>Español</h2><h3>Forma verbal</h3><dl><dt>1</dt><dd><span class="definicion-impropia"><a>Gerundio</a>&#160;de&#160;</span><a>correr</a>.</dd></dl>"#);
        assert_eq!(l, Some((0, "correr".to_string())));
        assert_eq!(s[0]["text"], "Gerundio de correr.");
    }
    #[test]
    fn sentidos_y_ejemplos() {
        let (s, l, e) = parse_es(r#"<h2>Español</h2><h3>Etimología 1</h3><p>Del griego.</p><h4>Adjetivo</h4><dl><dt>1</dt><dd>Que dura poco.<ul><li><b>Sinónimos:</b> breve, fugaz.</li></ul></dd></dl><dl><dd><ul><li><b>Ejemplo:</b> Insecto <i>efímero</i>.</li></ul></dd></dl><h2>Francés</h2><dl><dt>1</dt><dd>Otro.</dd></dl>"#);
        assert_eq!((s.len(), l, e.as_str()), (1, None, "Del griego."));
        assert_eq!(s[0]["pos"], "Adjetivo");
        assert_eq!(s[0]["example"], "Insecto efímero.");
        assert_eq!(s[0]["synonyms"], "breve, fugaz");
    }
}
