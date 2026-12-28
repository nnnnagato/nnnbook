<script>
  import { S, fail, logout, saveMe, set, settings, setDisplay, toast } from '../lib/state.svelte.js'
  import { chooseMotion, moves } from '../lib/moving.svelte.js'
  import { APP_THEMES, appTheme, contrast, FONTS, pageTheme } from '../lib/themes.js'
  import { get, isNative, request, session } from '../lib/api.js'
  import { files } from '../lib/idb.js'
  import { plural } from '../lib/format.js'
  import Avatar, { TONES } from '../ui/Avatar.svelte'
  import Range from '../ui/Range.svelte'
  import ReaderSettings from '../ui/ReaderSettings.svelte'
  import GoalSheet from '../ui/GoalSheet.svelte'
  import Sheet from '../ui/Sheet.svelte'
  import Install from '../ui/Install.svelte'
  import Qr from '../ui/Qr.svelte'
  import Host from '../ui/Host.svelte'
  import Mudanza from '../ui/Mudanza.svelte'
  const local = !isNative && /^(localhost|127\.)/.test(location.hostname), addr = isNative ? session.server : location.origin, site = /\/\/(localhost|127\.)/.test(addr) ? '' : addr
  const s = $derived(settings()), pg = $derived(pageTheme(s)), c = $derived(s.custom)
  let name = $state(S.me.name), bio = $state(S.me.bio), goal = $state(false), pass = $state(false), kill = $state(false), a = $state(''), b = $state(''), out = $state(false)
  const low = $derived(s.theme === 'custom' && contrast(c.bg, c.ink) < 4.5)
  const custom = p => set({ theme: 'custom', custom: { ...c, ...p } })
  async function exportAll() { try { const d = await get('/me/export'), el = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })), download: 'nnnbook.json' }); el.click() } catch (e) { fail(e) } }
  async function changePass(shut) { try { await request('POST', '/me/password', { password: a, new: b }); shut(); toast('Contraseña cambiada. Se cerró la sesión en tus otros dispositivos') } catch (e) { fail(e) } a = b = '' }
  async function remove() { try { await request('POST', '/me/delete', { password: a }); await logout() } catch (e) { fail(e) } a = '' }
  async function free() { if (S.pending) return toast('Hay cambios por enviar. Conéctate antes de liberar espacio', { error: true }); await files.clear(); toast('Los libros se descargarán otra vez al abrirlos') }
</script>
<div class="pagebox"><h1>Ajustes</h1>
  <div class="cols">
    <section class="stack"><h2>Perfil</h2>
      <div class="row"><Avatar user={{ ...S.me, name: name || S.me.name }} size={72} /><div class="tones" role="group" aria-label="Color">{#each TONES as t, i}<button style:background={t[0]} aria-pressed={S.me.color === i} aria-label="Color {i + 1}" onclick={() => saveMe({ color: i })}></button>{/each}</div></div>
      <label class="field">Nombre<input bind:value={name} maxlength="50" onchange={() => { if (name.trim()) { saveMe({ name: name.trim() }); toast('Nombre guardado') } else name = S.me.name }} /></label>
      <label class="field">Sobre ti<textarea bind:value={bio} maxlength="280" rows="3" onchange={() => { saveMe({ bio: bio.trim() }); toast('Guardado') }}></textarea></label>
      <label class="row"><input type="checkbox" checked={S.me.visibility === 'friends'} onchange={e => saveMe({ visibility: e.currentTarget.checked ? 'friends' : 'private' })} /><span>Mis amigos ven lo que leo<br /><span class="soft small">Libros, porcentajes, reseñas y comentarios. Tus archivos nunca se comparten.</span></span></label></section>
    <section class="stack"><h2>Meta</h2><p>{plural(S.me.goal_minutes, 'minuto', 'minutos')} al día y {plural(S.me.goal_books, 'libro', 'libros')} este año.</p><div><button class="btn main" onclick={() => goal = true}>Cambiar meta</button></div></section>

    <section class="stack"><h2>Aspecto de la app</h2>
      <div class="themes"><button class="th" aria-pressed={s.theme === 'auto'} onclick={() => set({ theme: 'auto' })}><span class="auto"></span>Automático</button>
        {#each Object.entries(APP_THEMES) as [k, t]}<button class="th" aria-pressed={s.theme === k} onclick={() => set({ theme: k })}><span style:background={t.bg} style:border-bottom-color={t.wood[1]}>{#each t.cloth as c}<i style:background={c}></i>{/each}</span>{t.name}</button>{/each}
        <button class="th" aria-pressed={s.theme === 'custom'} onclick={() => custom({})}><span style:background={c.bg} style:border-bottom-color={appTheme({ ...s, theme: 'custom' }).wood[1]}><i style:background={c.ink}></i><i style:background={c.ribbon}></i></span>El tuyo</button></div>
      {#if s.theme === 'custom'}<div class="row wrap">{#each [['bg', 'Fondo'], ['ink', 'Texto'], ['ribbon', 'Cinta']] as [k, l]}<label class="row"><input type="color" value={c[k]} oninput={e => custom({ [k]: e.currentTarget.value })} /> {l}</label>{/each}</div>{#if low}<p class="err">El texto se distingue poco del fondo. Prueba con más contraste.</p>{/if}{/if}
      <label class="field">Letra de la app<select value={s.font} onchange={e => set({ font: e.currentTarget.value })}>{#each Object.entries(FONTS) as [k, f]}<option value={k}>{f.name}</option>{/each}</select></label>
      <label class="field"><span class="num">Tamaño {s.scale} %</span><Range value={s.scale} min={85} max={140} step={5} onchange={scale => set({ scale })} /></label>
      <label class="row"><input type="checkbox" checked={moves(s.motion)} onchange={e => { chooseMotion(e.currentTarget.checked); set({ motion: e.currentTarget.checked }) }} /> Animaciones</label></section>

    <section class="stack"><h2>Lector</h2><div class="sample" style:background={pg.bg} style:color={pg.fg} style:font-family={(FONTS[s.reader.font] ?? FONTS.literata).css} style:font-size="{s.reader.size}px" style:line-height={s.reader.line} style:letter-spacing="{s.reader.spacing / 100}em" style:text-align={s.reader.justify ? 'justify' : 'start'}>En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo de los de lanza en astillero.</div><ReaderSettings /></section>

    <section class="stack"><h2>En tus dispositivos</h2><Mudanza /><Install /><Host />
      {#if site}<div class="qr"><Qr text={site} /><p>Escanea este código con tu celular, entra con <b>@{S.me.username}</b> y tendrás la misma biblioteca. Lo que añadas en uno aparece en el otro.</p></div>{:else if local}<p>Estás usando nnnbook desde <b>localhost</b>, una dirección que solo existe en este PC. Para sincronizar con tu celular, entra desde la dirección de red o de internet de tu servidor.</p>{/if}
      <p class="soft small">Los libros que abres se guardan en este dispositivo para leer sin conexión.</p><div><button class="btn" onclick={free}>Liberar espacio</button></div></section>
    <section class="stack"><h2>Cuenta</h2><p class="soft">@{S.me.username}{#if isNative && session.server}<br /><span class="small">{session.server}</span>{/if}</p>
      <div class="row wrap"><button class="btn" onclick={exportAll}>Descargar mis datos</button><button class="btn" onclick={() => pass = true}>Cambiar contraseña</button><button class="btn" onclick={() => S.pending ? out = true : logout()}>Cerrar sesión</button><button class="btn danger" onclick={() => kill = true}>Eliminar cuenta</button></div>
      <p class="soft small">Definiciones de Wikcionario (CC BY-SA). Datos de libros de Open Library.</p></section>
  </div></div>
<GoalSheet bind:open={goal} />
<Sheet bind:open={pass} title="Cambiar contraseña">{#snippet children(shut)}<form class="stack" onsubmit={e => { e.preventDefault(); changePass(shut) }}><label class="field">Contraseña actual<input type="password" autocomplete="current-password" bind:value={a} required /></label><label class="field">Contraseña nueva <small>Al menos 8 caracteres</small><input type="password" autocomplete="new-password" minlength="8" bind:value={b} required /></label><button class="btn main">Cambiar contraseña</button></form>{/snippet}</Sheet>
<Sheet bind:open={out} title="Hay cambios sin enviar">{#snippet children(shut)}<p>Si cierras sesión ahora se perderán {plural(S.pending, 'cambio', 'cambios')} que este dispositivo aún no pudo guardar.</p><div class="row wrap"><button class="btn main" onclick={shut}>Esperar</button><button class="btn danger" onclick={logout}>Cerrar sesión</button></div>{/snippet}</Sheet>
<Sheet bind:open={kill} title="¿Eliminar tu cuenta?">{#snippet children(shut)}<p>Se borran tus libros, archivos, comentarios y amistades. No se puede deshacer.</p><form class="stack" onsubmit={e => { e.preventDefault(); remove() }}><label class="field">Escribe tu contraseña<input type="password" autocomplete="current-password" bind:value={a} required /></label><button class="btn main">Eliminar cuenta</button></form>{/snippet}</Sheet>
<style>
  h1 { margin-bottom: 2rem; } .cols { columns: 1; } section { break-inside: avoid; margin-bottom: 3.50rem; } @media (min-width: 1000px) { .cols { columns: 2; column-gap: 5rem; } }
  .tones { display: flex; flex-wrap: wrap; gap: .5rem; } .tones button { width: 2.20rem; height: 2.20rem; border-radius: .35rem; } .tones [aria-pressed=true] { outline: 3px solid var(--ink); outline-offset: 2px; }
  .themes { display: grid; grid-template-columns: repeat(auto-fill, minmax(5.40rem, 1fr)); gap: .9rem; } .th { display: grid; gap: .4rem; justify-items: center; font-size: .88rem; font-weight: 600; } .th span { width: 100%; aspect-ratio: 1.300; border-radius: var(--page); overflow: hidden; border: 1.5px solid var(--line); border-bottom: .5rem solid var(--w2); display: flex; align-items: flex-end; justify-content: center; gap: 2px; transition: transform .2s var(--out); } .th i { width: 13%; height: 62%; border-radius: 2px 2px 0 0; } .th i + i { height: 50%; } .th i:nth-child(3) { height: 68%; } .th:hover span { transform: translateY(-3px); } .th[aria-pressed=true] span { outline: 3px solid var(--ribbon); outline-offset: 2px; } .auto { background: linear-gradient(115deg, #e2e8d8 50%, #1e2b27 50%); }
  .qr { display: flex; flex-wrap: wrap; gap: 1.20rem; align-items: center; } .qr p { flex: 1; min-width: 14rem; }
  .sample { padding: 1.30rem; border-radius: var(--page-lg); border: 1.50px solid var(--line); overflow: hidden; }
</style>
