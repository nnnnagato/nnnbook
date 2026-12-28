<script>
  import Logo from '../ui/Logo.svelte'
  import Mark from '../ui/Mark.svelte'
  import Cover from '../ui/Cover.svelte'
  import Avatar from '../ui/Avatar.svelte'
  import WordCard from '../ui/WordCard.svelte'
  import { CLOTH } from '../ui/Cover.svelte'
  import { longPress, wordAt } from '../lib/words.js'
  let track = $state(), p = $state(0), card = $state(null)
  const onscroll = () => { const r = track.getBoundingClientRect(); p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))) }
  const D = {
    hidalgo: ['Persona de la nobleza más baja de Castilla, con linaje pero a menudo sin fortuna.', 'Sustantivo'], astillero: ['Percha donde se colgaban las lanzas en las casas nobles.', 'Sustantivo'], adarga: ['Escudo de cuero, de forma ovalada o de corazón.', 'Sustantivo'],
    rocín: ['Caballo de mala raza, flaco y de poca altura.', 'Sustantivo'], galgo: ['Perro muy veloz, de cuerpo delgado y patas largas, usado para cazar liebres.', 'Sustantivo'], corredor: ['Que corre mucho.', 'Adjetivo'], flaco: ['De pocas carnes.', 'Adjetivo'], lanza: ['Arma formada por un asta larga con una punta de hierro.', 'Sustantivo'],
  }
  const show = w => { const k = w.toLowerCase(), d = D[k]; card = { word: k, entry: d ? { word: k, senses: [{ pos: d[1], text: d[0] }] } : { word: k, senses: [{ text: 'Dentro de la app verás aquí su definición. En esta muestra prueba con hidalgo, adarga o rocín.' }] } } }
  const demo = el => { const lp = longPress(el, (x, y) => { const h = wordAt(document, x, y); if (!h) return false; getSelection()?.removeAllRanges(); show(h.word) }); return lp.destroy }
  const text = ['En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un ', '*hidalgo', ' de los de ', '*lanza', ' en ', '*astillero', ', ', '*adarga', ' antigua, ', '*rocín', ' flaco y ', '*galgo', ' corredor.']
  const shelf = [['Don Quijote', 60, 205], ['La Regenta', 56, 190], ['Niebla', 34, 172], ['Martín Rivas', 48, 200], ['Emma', 40, 180], ['Drácula', 46, 208], ['Marianela', 34, 170], ['María', 38, 186], ['Frankenstein', 40, 196], ['Moby Dick', 62, 210], ['Azul', 34, 168]]
</script>
<svelte:window {onscroll} />
<header class="top"><Logo h={27} /><nav class="row"><a class="btn" href="#/entrar">Entrar</a></nav></header>
<section class="track" bind:this={track}><div class="stick">
  <div class="mark"><Mark value={Math.max(.04, p * 1.08)} size="100%" weight={10} /></div>
  <div class="copy"><h1>Lee un poco. Todos los días.</h1><p class="count num" aria-hidden="true">{Math.round(Math.min(1, p * 1.08) * 20)} de 20 minutos</p>
    <div class="row wrap"><a class="btn main" href="#/crear">Empezar a leer</a><span class="soft">Baja despacio: así se escribe tu meta del día.</span></div></div>
</div></section>
<section class="word"><div class="txt"><h2>Mantén pulsada una palabra</h2><p>Si no la conoces, aparece su ficha con la definición y sigues leyendo sin salir del libro. Pruébalo aquí.</p></div>
  <p class="quijote" {@attach demo}>{#each text as t}{#if t[0] === '*'}<span role="button" tabindex="0" onclick={() => show(t.slice(1))} onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(t.slice(1)) } }}>{t.slice(1)}</span>{:else}{t}{/if}{/each}</p></section>
<section class="lib"><h2>Tu estante, con todo lo que has leído</h2><p>Sube tus EPUB, PDF, MOBI o DOCX, o anota los libros en papel. La cinta marca por dónde vas.</p>
  <div class="shelf" aria-hidden="true">{#each shelf as [t, w, h], i}<span style:width="{w}px" style:height="{h}px" style:background={CLOTH[i % 10][0]} style:color={CLOTH[i % 10][1]} class={[{ lean: i === 10 }]} style:--i={i}><b>{t}</b>{#if i % 4 === 1}<i style:height="{30 + i * 6}%"></i>{/if}</span>{/each}</div><div class="board"></div></section>
<section class="pals"><div><h2>Lee acompañado</h2><p>Mira qué están leyendo tus amigos, por qué porcentaje van y qué comentan. Lo que habla de una parte a la que no has llegado se tapa solo.</p></div>
  <div class="sample" aria-label="Ejemplo de actividad"><div class="cv"><Cover book={{ title: 'Drácula', author: 'Bram Stoker', progress: .62 }} /></div><div class="stack"><p class="row"><Avatar user={{ name: 'Ana', color: 2 }} /> <span><b>Ana</b> comentó <b>Drácula</b></span></p><p class="veil">Habla del 62 %. Tú vas por el 40 %.</p></div></div></section>
<section class="end"><h2>En tu celular, tu PC y la web</h2><p>Avanzas en uno y continúas en el otro, en la misma línea. También sin conexión.</p><a class="btn main" href="#/crear">Crear cuenta</a></section>
<footer><Logo h={22} /><span class="soft">Lee un poco. Todos los días.</span></footer>
{#if card}{#key card}<WordCard {...card} onclose={() => card = null} />{/key}{/if}
<style>
  .top { position: fixed; inset: 0 0 auto; z-index: 10; display: flex; justify-content: space-between; align-items: center; padding: calc(.9rem + env(safe-area-inset-top)) clamp(1.100rem, 4vw, 3rem) .6rem; background: linear-gradient(var(--bg) 60%, transparent); }
  section { padding: 7rem clamp(1.100rem, 6vw, 6rem); } h2 { font-size: clamp(2rem, 1.300rem + 3vw, 3.500rem); max-width: 16ch; } section p { max-width: 46ch; font-size: 1.150rem; }
  .track { height: 230vh; padding: 0; } .stick { position: sticky; top: 0; height: 100dvh; display: grid; grid-template-rows: 1fr auto; padding: 6rem clamp(1.100rem, 6vw, 6rem) 2.500rem; overflow: clip; } .mark { align-self: end; width: min(100%, 118vh); margin-bottom: 2.500rem; } .copy { display: grid; gap: 1rem; } .copy h1 { font-size: clamp(2.300rem, 1.400rem + 4vw, 4.600rem); } .count { font-weight: 600; } @media (max-width: 700px) { .mark { align-self: center; } }
  .word { background: var(--ink); color: var(--bg); display: grid; gap: 3rem; } .quijote { font: 400 clamp(1.500rem, 1rem + 2.300vw, 2.600rem) / 1.500 'Literata Variable', serif; max-width: 28ch; user-select: none; -webkit-user-select: none; touch-action: pan-y; } .quijote span { cursor: pointer; background: linear-gradient(var(--mark), var(--mark)) 0 92% / 100% 3px no-repeat; transition: background-size .3s, color .2s; } .quijote span:hover { background-size: 100% 88%; color: #1a1a1a; } @media (min-width: 1000px) { .word { grid-template-columns: 1fr 1.500fr; align-items: center; } }
  .lib p { margin: 1rem 0 3.500rem; } .shelf { display: flex; align-items: flex-end; gap: 3px; height: 235px; clip-path: inset(-30px 0 0 0); } .board { height: 8px; background: var(--ink); } .shelf span { position: relative; flex: none; border-radius: 3px .7rem 0 0; display: grid; place-items: center; box-shadow: inset 5px 0 5px -3px rgb(255 255 255 / .25), inset -6px 0 7px -4px rgb(0 0 0 / .28); } .shelf b { writing-mode: vertical-rl; font: 700 1.050rem var(--display); } .shelf i { position: absolute; top: -9px; right: 5px; width: 9px; background: var(--ribbon); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 5px), 0 100%); } .lean { margin-left: 2.700rem; rotate: -12deg; transform-origin: 0 100%; }
  @supports (animation-timeline: view()) { .shelf span { animation: stand linear both; animation-timeline: view(); animation-range: entry calc(20% + var(--i) * 5%) cover calc(28% + var(--i) * 2.500%); } @keyframes stand { from { transform: translateY(110%); } } .cv { animation: swing linear both; animation-timeline: view(); } @keyframes swing { from { transform: rotate(-9deg) translateY(50px); } to { transform: rotate(5deg) translateY(-50px); } } }
  .pals { display: grid; gap: 3rem; } .pals p { margin-top: 1rem; } .sample { display: flex; gap: 2rem; align-items: center; } .cv { width: clamp(8rem, 24vw, 15rem); flex: none; } .veil { background: var(--sunk); padding: 1rem 1.200rem; border-radius: var(--page); font-size: 1rem; } .sample p { margin: 0; } @media (min-width: 1000px) { .pals { grid-template-columns: 1fr 1.200fr; align-items: center; } }
  .end { background: var(--mark); color: #1c1c1c; display: grid; gap: 1.200rem; justify-items: start; } .end .btn { background: #1c1c1c; color: #fff; } footer { display: flex; flex-wrap: wrap; gap: .6rem 1.500rem; align-items: baseline; padding: 2rem clamp(1.100rem, 6vw, 6rem) calc(2rem + env(safe-area-inset-bottom)); }
</style>
