<script>
  import { get } from '../lib/api.js'
  import { kv } from '../lib/idb.js'
  import { S, fail } from '../lib/state.svelte.js'
  import Event from './Event.svelte'
  let { user = null, limit = 0, empty, pick = null } = $props()
  let list = $state(null), more = $state(false), busy = $state(false)
  const path = $derived(user ? `&user=${user}` : '')
  $effect(() => {
    S.tick.feed
    const key = `feed${user ?? ''}`
    get(`/feed?${path}`).then(v => { list = v; more = v.length === 30; kv.set(key, v).catch(() => {}) }).catch(async () => { list ??= (await kv.get(key)) ?? [] })
  })
  async function older() {
    if (busy || !more) return
    busy = true
    try { const v = await get(`/feed?before=${list.at(-1).created}${path}`); list = [...list, ...v.filter(x => !list.some(y => y.id === x.id))]; more = v.length === 30 } catch (e) { more = false; fail(e) }
    busy = false
  }
  const watch = el => { const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) older() }, { rootMargin: '600px' }); o.observe(el); return () => o.disconnect() }
</script>
{#if list}
  {#each limit ? list.slice(0, limit) : list as e (e.id)}<Event {e} start={pick === e.id} />{:else}{@render empty?.()}{/each}
  {#if more && !limit}<div {@attach watch} style="height:2rem"></div>{/if}
{/if}
