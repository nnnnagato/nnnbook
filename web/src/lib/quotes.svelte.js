import { get } from './api.js'
import { kv } from './idb.js'
import { S } from './state.svelte.js'
/** Todas las citas y comentarios propios; disponibles también sin conexión. */
export const quotes = $state({ list: null })
$effect.root(() => {
  $effect(() => {
    S.tick.notes
    const me = S.me?.id
    if (!me) { quotes.list = null; return }
    get('/quotes').then(v => { quotes.list = v; kv.set('quotes', v).catch(() => {}) }).catch(async () => { quotes.list ??= (await kv.get('quotes')) ?? [] })
  })
})
