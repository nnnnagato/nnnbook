// Convierte cualquier formato de texto en un «libro» que el motor de lectura sabe paginar.
import { isIOS } from './platform.js'
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const decode = buf => {
  const b = new Uint8Array(buf)
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b)
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b)
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b) } catch { return new TextDecoder('windows-1252').decode(b) }
}
export const ext = name => (name ?? '').toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? ''
export const EXTS = ['epub', 'pdf', 'mobi', 'azw', 'azw3', 'prc', 'fb2', 'fbz', 'cbz', 'docx', 'odt', 'rtf', 'txt', 'md', 'markdown', 'html', 'htm', 'xhtml']
// iOS no deja elegir archivos cuya extensión no conoce, como .azw3: ahí se muestran todos.
export const ACCEPT = isIOS ? '' : EXTS.map(e => '.' + e).join(',')

const CHAPTER = /^(cap[íi]tulo|chapter|parte|part|pr[óo]logo|ep[íi]logo|libro|introducci[óo]n)\b.{0,70}$/i
export function textToHtml(t) {
  t = t.replace(/\r\n?/g, '\n').replace(/\t/g, '  ')
  const lines = t.split('\n')
  const long = lines.filter(l => l.length > 90).length
  const blank = /\n\s*\n/.test(t)
  // Con líneas cortadas a ancho fijo, el párrafo termina en la línea en blanco; si no, en cada salto.
  const paras = blank && long < lines.length * .3 ? t.split(/\n\s*\n+/).map(p => p.replace(/\s*\n\s*/g, ' ')) : lines
  return paras.map(p => p.trim()).filter(Boolean).map(p => CHAPTER.test(p) ? `<h2>${esc(p)}</h2>` : `<p>${esc(p)}</p>`).join('\n')
}
export function rtfToHtml(src) {
  const skip = /^(fonttbl|colortbl|stylesheet|info|pict|header|footer|headerl|headerr|footerl|footerr|object|listtable|listoverridetable|generator|themedata|datastore|latentstyles)$/
  const re = /\\([a-z]{1,32})(-?\d+)? ?|\\'([0-9a-f]{2})|\\([^a-z])|([{}])|[\r\n]+|([^\\{}\r\n]+)/gi
  const cp = new TextDecoder('windows-1252')
  const stack = []
  let st = { skip: false, uc: 1 }, drop = 0, para = '', out = ''
  const put = s => { if (st.skip) return; if (drop) { const n = Math.min(drop, s.length); s = s.slice(n); drop -= n } para += s }
  const end = () => { if (para.trim()) out += `<p>${esc(para.trim())}</p>\n`; para = '' }
  for (const [, word, num, hex, sym, brace, text] of src.matchAll(re)) {
    if (brace === '{') stack.push({ ...st })
    else if (brace === '}') { st = stack.pop() ?? st; drop = 0 }
    else if (word) {
      if (skip.test(word)) st.skip = true
      else if (word === 'par' || word === 'sect' || word === 'page') { if (!st.skip) end() }
      else if (word === 'line') put('\n')
      else if (word === 'tab') put(' ')
      else if (word === 'uc') st.uc = +num
      else if (word === 'u') { drop = 0; put(String.fromCharCode((+num + 65536) % 65536)); if (!st.skip) drop = st.uc }
      else put({ emdash: '—', endash: '–', lquote: '‘', rquote: '’', ldblquote: '“', rdblquote: '”', bullet: '•' }[word] ?? '')
    }
    else if (hex) put(cp.decode(new Uint8Array([parseInt(hex, 16)])))
    else if (sym === '*') st.skip = true
    else if (sym) put({ '~': '\u00a0', '_': '-', '-': '' }[sym] ?? sym)
    else if (text) put(text)
  }
  end()
  return out
}
async function odtToHtml(buf) {
  const { unzipSync, strFromU8 } = await import('fflate')
  const zip = unzipSync(new Uint8Array(buf), { filter: f => f.name === 'content.xml' })
  const doc = new DOMParser().parseFromString(strFromU8(zip['content.xml']), 'application/xml')
  const walk = n => [...n.childNodes].map(c => {
    if (c.nodeType === 3) return esc(c.data)
    const kids = () => walk(c)
    switch (c.localName) {
      case 'h': { const l = Math.min(4, +c.getAttribute('text:outline-level') || 1); return `<h${l}>${kids()}</h${l}>` }
      case 'p': return `<p>${kids()}</p>`
      case 'list': return `<ul>${kids()}</ul>`
      case 'list-item': return `<li>${kids()}</li>`
      case 's': return ' '.repeat(+c.getAttribute('text:c') || 1)
      case 'line-break': return '<br>'
      case 'annotation': case 'tracked-changes': case 'note': return ''
      default: return kids()
    }
  }).join('')
  return walk(doc.getElementsByTagName('office:text')[0] ?? doc)
}

async function toHtml(file) {
  const buf = await file.arrayBuffer()
  switch (ext(file.name)) {
    case 'docx': return (await (await import('mammoth/mammoth.browser.js')).default.convertToHtml({ arrayBuffer: buf })).value
    case 'odt': return odtToHtml(buf)
    case 'rtf': return rtfToHtml(new TextDecoder('windows-1252').decode(buf))
    case 'md': case 'markdown': return (await import('marked')).marked.parse(decode(buf))
    case 'html': case 'htm': case 'xhtml': return decode(buf)
    default: return textToHtml(decode(buf))
  }
}

export async function textBook(file) {
  const DOMPurify = (await import('dompurify')).default
  const raw = await toHtml(file)
  const clean = DOMPurify.sanitize(raw, { WHOLE_DOCUMENT: true, RETURN_DOM: true, FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe', 'video', 'audio'], FORBID_ATTR: ['style', 'srcset'] })
  const body = clean.querySelector('body') ?? clean
  let nodes = [...body.childNodes]
  // Muchas páginas web envuelven todo en un único contenedor.
  while (nodes.filter(n => n.nodeType === 1).length === 1 && ['DIV', 'MAIN', 'ARTICLE', 'SECTION'].includes(nodes.find(n => n.nodeType === 1).tagName)) nodes = [...nodes.find(n => n.nodeType === 1).childNodes]
  const parts = [], toc = []
  let cur = null, h = 0
  for (const n of nodes) {
    const head = n.nodeType === 1 && /^H[1-3]$/.test(n.tagName)
    if (!cur || head && cur.len > 1500 || cur.len > 60000) parts.push(cur = { html: '', len: 0 })
    if (head) { n.id ||= `nnn-${++h}`; toc.push({ label: n.textContent.trim().slice(0, 120) || 'Sin título', href: `s${parts.length - 1}#${n.id}` }) }
    const s = n.nodeType === 1 ? n.outerHTML : n.nodeType === 3 && n.data.trim() ? `<p>${esc(n.data)}</p>` : ''
    cur.html += s; cur.len += n.textContent?.length ?? 0
  }
  if (!body.textContent.trim() && !body.querySelector('img')) throw new Error('Este archivo no contiene texto que se pueda leer')
  const urls = new Map()
  const page = p => `<!doctype html><html><head><meta charset="utf-8"></head><body>${p.html}</body></html>`
  return {
    metadata: { title: clean.querySelector('title')?.textContent?.trim() || '', author: '', language: '' },
    dir: 'ltr', toc, rendition: {},
    sections: parts.map((p, i) => ({
      id: `s${i}`, size: p.html.length,
      load: () => { if (!urls.has(i)) urls.set(i, URL.createObjectURL(new Blob([page(p)], { type: 'text/html' }))); return urls.get(i) },
      unload: () => { URL.revokeObjectURL(urls.get(i)); urls.delete(i) },
      createDocument: () => new DOMParser().parseFromString(page(p), 'text/html'),
    })),
    splitTOCHref: href => href.split('#'),
    getTOCFragment: (doc, id) => doc.getElementById(id) ?? doc.body,
    resolveHref: href => {
      const [s, id] = href.split('#')
      let index = parts.findIndex((_, i) => `s${i}` === s)
      if (!s && id) index = parts.findIndex(p => p.html.includes(`id="${id}"`))
      return index < 0 ? null : { index, anchor: doc => doc.getElementById(id) ?? 0 }
    },
    isExternal: href => /^(https?|mailto):/i.test(href),
    destroy: () => { for (const u of urls.values()) URL.revokeObjectURL(u) },
  }
}

export async function makeBook(file) {
  const e = ext(file.name)
  if (['txt', 'md', 'markdown', 'html', 'htm', 'xhtml', 'docx', 'odt', 'rtf'].includes(e)) return textBook(file)
  const { makeBook } = await import('foliate-js/view.js')
  try { return await makeBook(file) } catch (err) {
    console.error(err)
    if (/encrypt|drm/i.test(err?.message)) throw new Error('Este libro tiene protección anticopia (DRM) y no se puede abrir aquí')
    throw new Error('No se pudo abrir el archivo. Puede estar dañado, protegido con DRM o tener un formato distinto a su extensión')
  }
}

const str = v => typeof v === 'string' ? v : v && typeof v === 'object' ? Object.values(v)[0] ?? '' : ''
const people = v => [v ?? []].flat().map(p => typeof p === 'string' ? p : str(p?.name)).filter(Boolean).join('; ')

export async function shrink(blob, max = 720) {
  const img = await createImageBitmap(blob)
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) })
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  img.close()
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('No se pudo leer la imagen')), 'image/jpeg', .85))
}

/** Título, autoría y portada tal como vienen dentro del archivo. */
export async function inspect(file) {
  const e = ext(file.name)
  if (!EXTS.includes(e)) throw new Error(`Los archivos .${e || '?'} no se pueden leer aquí. Prueba con EPUB, PDF, MOBI, DOCX o TXT`)
  const guess = file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim()
  if (e === 'pdf') return (await import('./pdf.js')).inspectPdf(file, guess)
  const book = await makeBook(file)
  const m = book.metadata ?? {}
  let cover = null
  try { const c = await book.getCover?.(); if (c) cover = await shrink(c) } catch { /* sin portada: se dibuja una */ }
  const title = str(m.title).trim()
  book.destroy?.()
  const text = new DOMParser().parseFromString(str(m.description), 'text/html').body.textContent.trim()
  return { title: (title && title !== file.name ? title : guess).slice(0, 290), author: people(m.author).slice(0, 290), lang: String([m.language ?? ''].flat()[0] ?? '').slice(0, 15), description: text.slice(0, 5900), cover }
}
