<script>
  import { settings, setReader, setDisplay, S } from '../lib/state.svelte.js'
  import { FONTS, PAGES, pageTheme } from '../lib/themes.js'
  import Range from './Range.svelte'
  let { pdf = false } = $props()
  const r = $derived(settings().reader)
  const auto = $derived(pageTheme({ ...settings(), reader: { ...r, page: 'auto' } }))
</script>
<div class="stack">
  <fieldset><legend>Fondo de la página</legend><div class="sw">
    {#each Object.entries(PAGES).map(([k, p]) => [k, p, k === 'auto' ? auto : p]) as [k, p, c]}<button style:background={c.bg} style:color={c.fg} aria-pressed={r.page === k} aria-label={p.name} title={p.name} onclick={() => setReader({ page: k })}>Aa</button>{/each}
    <button style:background={r.bg} style:color={r.fg} aria-pressed={r.page === 'custom'} aria-label="Personalizado" title="Personalizado" onclick={() => setReader({ page: 'custom' })}>Tú</button></div>
    {#if r.page === 'custom'}<div class="row wrap"><label class="row"><input type="color" value={r.bg} oninput={e => setReader({ bg: e.currentTarget.value })} /> Fondo</label><label class="row"><input type="color" value={r.fg} oninput={e => setReader({ fg: e.currentTarget.value })} /> Letra</label></div>{/if}</fieldset>
  <label class="field"><span class="num">Brillo {S.display.brightness} %</span><Range value={S.display.brightness} min={20} max={100} oninput={v => setDisplay({ brightness: v })} /></label>
  <label class="field"><span class="num">Luz cálida {S.display.warmth} %</span><Range value={S.display.warmth} min={0} max={100} oninput={v => setDisplay({ warmth: v })} /></label>
  {#if pdf}<label class="field"><span class="num">Tamaño de la página {r.zoom ?? 100} %</span><Range value={r.zoom ?? 100} min={50} max={250} step={10} onchange={v => setReader({ zoom: v })} /></label>
  {:else}
  <fieldset><legend>Letra</legend><div class="fonts">{#each Object.entries(FONTS) as [k, f]}<button style:font-family={f.css} aria-pressed={!r.original && r.font === k} onclick={() => setReader({ font: k, original: false })}>{f.name}</button>{/each}<button aria-pressed={r.original} onclick={() => setReader({ original: true })}>La del libro</button></div></fieldset>
  <label class="field"><span class="num">Tamaño {r.size}</span><Range value={r.size} min={12} max={40} oninput={size => setReader({ size })} /></label>
  <label class="field"><span class="num">Interlineado {r.line.toFixed(1)}</span><Range value={r.line} min={1.1} max={2.4} step={.1} oninput={line => setReader({ line })} /></label>
  <label class="field"><span class="num">Espacio entre letras {r.spacing}</span><Range value={r.spacing} min={0} max={10} oninput={spacing => setReader({ spacing })} /></label>
  <label class="field"><span>Ancho del texto</span><Range value={r.width} min={400} max={1100} step={20} oninput={width => setReader({ width })} /></label>
  <div class="tabs" role="group" aria-label="Pasar página"><button aria-pressed={r.flow === 'paged'} onclick={() => setReader({ flow: 'paged' })}>Por páginas</button><button aria-pressed={r.flow === 'scroll'} onclick={() => setReader({ flow: 'scroll' })}>Desplazando</button></div>
  <label class="row"><input type="checkbox" checked={r.justify} onchange={e => setReader({ justify: e.currentTarget.checked })} /> Alinear a ambos lados</label>
  <label class="row"><input type="checkbox" checked={r.columns > 1} onchange={e => setReader({ columns: e.currentTarget.checked ? 2 : 1 })} /> Dos columnas en pantallas anchas</label>
  {/if}
  <label class="row"><input type="checkbox" checked={r.awake} onchange={e => setReader({ awake: e.currentTarget.checked })} /> Mantener la pantalla encendida</label>
</div>
<style>
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; display: grid; gap: .7rem; } legend { font-weight: 600; padding: 0 0 .5rem; }
  .sw { display: flex; flex-wrap: wrap; gap: .6rem; } .sw button { width: 3rem; height: 3.40rem; border-radius: .6rem 1.2rem .6rem .6rem; border: 1.5px solid var(--line); text-align: center; font-family: var(--display); transition: transform .4s var(--spring); } .sw [aria-pressed=true] { outline: 3px solid var(--ribbon); outline-offset: 2px; transform: translateY(-4px); }
  .fonts { display: flex; flex-wrap: wrap; gap: .4rem; } .fonts button { padding: .5rem .95rem; min-height: 2.75rem; border-radius: 3rem; background: var(--sunk); } .fonts [aria-pressed=true] { background: var(--ink); color: var(--on-ink); }
</style>
