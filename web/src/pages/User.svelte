<script>
  import { get, request } from '../lib/api.js'
  import { S, fail, loadFriends, logout, toast } from '../lib/state.svelte.js'
  import { kv } from '../lib/idb.js'
  import { minutes, today } from '../lib/format.js'
  import { go } from '../lib/router.svelte.js'

  import Balda from '../ui/Balda.svelte'
  import Marco from '../ui/Marco.svelte'
  import Objeto from '../ui/Objeto.svelte'
  import Repisas from '../ui/Repisas.svelte'
  import Activity from '../ui/Activity.svelte'
  import Feed from '../ui/Feed.svelte'
  import Escalera from '../ui/Escalera.svelte'
  import Sheet from '../ui/Sheet.svelte'

  let { args } = $props()
  const name = $derived(args[0]), me = $derived(name === S.me.username)
  let other = $state(null), err = $state(''), bye = $state(false)
  $effect(() => { S.tick.friends; S.tick.feed; if (!me) get(`/users/${encodeURIComponent(name)}?day=${today()}`).then(v => { other = v; err = ''; kv.set('u:' + name, v).catch(() => {}) }).catch(async e => { other ??= e.status ? null : (await kv.get('u:' + name)) ?? null; if (!other) err = e.message }) })
  const u = $derived(me ? { ...S.me, relation: 'me', books: S.books, stats: S.stats } : other)
  const of = (k, f) => (u?.books ?? []).filter(b => b.status === k).sort(f)
  const reading = $derived(of('reading', (a, b) => b.progress_at - a.progress_at)), want = $derived(of('want', (a, b) => b.added - a.added))
  // Los leídos van del más reciente al más antiguo; el estante crece por el principio.
  const read = $derived(of('read', (a, b) => (b.finished_on ?? '').localeCompare(a.finished_on ?? '')))
  const favs = $derived(u?.books?.filter(b => b.fav) ?? [])
  const act = async (m, p, b, ok) => { try { await request(m, p, b); await loadFriends(); S.tick.friends++; toast(ok) } catch (e) { fail(e) } }
</script>
<div>
  {#if err}<div class="pagebox empty"><h1>{err}</h1><a class="btn main" href="#/amigos">Buscar amigos</a></div>
  {:else if u}
    <div class="mueble">
      <Balda h="clamp(21rem, 52svh, 27rem)" name="@{u.username}">
        <div class="yo"><span class="retrato"><Marco user={u} size={158} /></span><div class="quien"><h1>{u.name}</h1>{#if u.bio}<p class="bio">{u.bio}</p>{/if}
          {#if u.stats}<p class="facts num"><span><b>{u.stats.read}</b> {u.stats.read === 1 ? 'libro leído' : 'libros leídos'}</span><span><b>{minutes(u.stats.total)}</b> de lectura</span>{#if u.stats.streak}<span><b>{u.stats.streak}</b> {u.stats.streak === 1 ? 'día seguido' : 'días seguidos'}</span>{:else if u.stats.best}<span><b>{u.stats.best}</b> {u.stats.best === 1 ? 'día' : 'días'} de mejor racha</span>{/if}</p>{/if}
          <div class="row wrap">{#if !me}{#if u.relation === 'none'}<button class="btn main" onclick={() => act('POST', '/friends', { username: u.username }, 'Solicitud enviada')}>Agregar</button>
            {:else if u.relation === 'incoming'}<button class="btn main" onclick={() => act('POST', `/friends/${u.id}/accept`, undefined, 'Solicitud aceptada')}>Aceptar solicitud</button>
            {:else if u.relation === 'sent'}<button class="btn" onclick={() => act('DELETE', `/friends/${u.id}`, undefined, 'Solicitud cancelada')}>Cancelar solicitud</button>
            {:else}<button class="btn" onclick={() => bye = true}>Dejar de ser amigos</button>{/if}{/if}</div></div><span class="ob"><Objeto name="reloj" /></span><span class="ob"><Objeto name="planta" size={1.1} /></span></div>
        {#snippet plate()}{#if me}<nav class="mine" aria-label="Lo tuyo">{#each [['anio', 'Tu año en libros'], ['diario', 'Diario'], ['citas', 'Citas'], ['palabras', 'Palabras'], ['ajustes', 'Ajustes']] as [p, l]}<a href="#/{p}">{l}</a>{/each}</nav>{/if}{/snippet}
      </Balda>
      {#if u.books}
        <Repisas list={reading} name="Leyendo ahora" id="r-reading" face deco={1}>{#snippet actions(b)}{#if me && b.file_name}<div><button class="btn main" onclick={() => go(`leer/${b.id}`)}>Seguir leyendo</button></div>{/if}{/snippet}
          {#snippet empty()}<h3>{me ? 'Ningún libro abierto ahora' : `${u.name} no tiene ningún libro abierto`}</h3>{#if me}<p>Cuando empieces uno, estará aquí de frente con su avance.</p><a class="btn main" href="#/biblioteca">Elegir de mi biblioteca</a>{/if}{/snippet}</Repisas>
        <Repisas list={read} name="Leídos{read.length ? `, ${read.length}` : ''}" id="r-read" deco={2}>{#snippet empty()}<h3>{me ? 'Tu estante de leídos empieza vacío' : 'Todavía no hay libros terminados'}</h3>{#if me}<p>Cada libro que termines ocupará su sitio aquí. Los que leíste antes también cuentan: puedes importarlos de Goodreads.</p>{/if}{/snippet}</Repisas>
        {#if favs.length}<Repisas list={favs} name="Favoritos" id="r-fav" deco={5} />{/if}
        {#if want.length}<Repisas list={want} name="Por leer" id="r-want" deco={3} />{/if}
      {/if}
      <div class="cajon" id="r-act" data-balda="Actividad">
        {#if u.stats}<div><Activity days={u.stats.days} mine={me} since={me ? S.me.created : null} /></div>
          <section class="feed"><h2>Novedades</h2><Feed user={u.id}>{#snippet empty()}<p class="soft">Sin actividad por ahora.</p>{/snippet}</Feed></section>
        {:else if !me}<p class="soft">{u.relation === 'friends' ? `${u.name} tiene su actividad en privado.` : `Cuando sean amigos verás qué lee ${u.name}, sus porcentajes y sus comentarios.`}</p>{/if}</div>
    </div>
    <Escalera watch={u.books} />    <Sheet bind:open={bye} title="¿Dejar de ser amigos?">{#snippet children(shut)}<p>Ninguno de los dos verá la actividad del otro. Pueden volver a agregarse cuando quieran.</p><div class="row wrap"><button class="btn main" onclick={() => { act('DELETE', `/friends/${u.id}`, undefined, 'Ya no son amigos'); shut() }}>Dejar de ser amigos</button><button class="btn" onclick={shut}>Volver</button></div>{/snippet}</Sheet>
  {/if}
</div>
<style>
  .yo { display: flex; align-items: flex-end; gap: clamp(1.2rem, 3.4vw, 3rem); width: 100%; padding-top: calc(1.6rem + env(safe-area-inset-top)); } .quien { flex: 1; min-width: 0; display: grid; gap: .8rem; align-self: center; } .quien h1 { font-size: clamp(2.1rem, 1.3rem + 2.8vw, 3.8rem); } .bio { max-width: 52ch; font-size: 1.08rem; }
  .facts { display: flex; flex-wrap: wrap; gap: .5rem 2.2rem; } .facts span { color: var(--soft); } .facts b { display: block; font: 400 1.75rem / 1.15 var(--display); color: var(--ink); }
  .mine { display: flex; flex-wrap: wrap; gap: .2rem 1.3rem; } .mine a { color: var(--cream); font-weight: 600; font-size: .95rem; text-decoration: none; padding: .35rem 0; text-shadow: 0 1px 2px rgb(20 8 2 / .6); } .mine a:hover { text-decoration: underline; text-underline-offset: .25em; }
  .cajon { display: grid; gap: 3.5rem; } .cajon > * { width: 100%; min-width: 0; } .feed { max-width: 46rem; margin-inline: 0; } .feed h2 { margin-bottom: .8rem; } h3 { font-size: 1.5rem; }
  @media (max-width: 1099px) { .ob { display: none; } } @media (max-width: 599px) { .retrato :global(.m) { --s: 104px !important; } .facts { gap: .4rem 1.1rem; font-size: .84rem; } .facts b { font-size: 1.3rem; } }</style>
