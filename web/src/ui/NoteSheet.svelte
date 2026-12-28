<script>
  import Sheet from './Sheet.svelte'
  import { addNote, S, fail, toast } from '../lib/state.svelte.js'
  import { request } from '../lib/api.js'
  import { pct } from '../lib/format.js'
  let { open = $bindable(false), book, note = null, quote = '', cfi = '', progress = null, onsaved } = $props()
  let body = $state(''), spoiler = $state(false), priv = $state(false)
  $effect(() => { if (open) { body = note?.body ?? ''; spoiler = note?.spoiler ?? false; priv = note?.private ?? false } })
  async function save(shut) {
    if (!body.trim() && !quote && !note?.quote) return toast('Escribe un comentario', { error: true })
    if (note) { try { await request('PATCH', `/notes/${note.id}`, { body: body.trim(), spoiler, private: priv }); S.tick.notes++ } catch (e) { return fail(e) } }
    else { addNote(book.id, { body: body.trim(), quote, cfi, progress: progress ?? book.progress, spoiler, private: priv }); toast('Comentario guardado') }
    onsaved?.(); shut()
  }
</script>
<Sheet bind:open title={note ? 'Editar comentario' : 'Comentar'}>
  {#snippet children(shut)}
    {#if quote || note?.quote}<blockquote class="q">{quote || note.quote}</blockquote>{/if}
    <label class="field">Tu comentario <small class="num">En el {pct(note?.progress ?? progress ?? book.progress)} % de {book.title}</small><textarea bind:value={body} maxlength="5000" rows="5"></textarea></label>
    <label class="row"><input type="checkbox" bind:checked={spoiler} /> Cuenta algo de la trama</label>
    <label class="row"><input type="checkbox" bind:checked={priv} /> Solo para mí</label>
    <button class="btn main" onclick={() => save(shut)}>Guardar comentario</button>
  {/snippet}
</Sheet>
<style>.q { background: var(--mark); color: #1d1d1d; padding: .7rem 1rem; border-radius: var(--page); font-family: 'Literata Variable', serif; max-height: 9rem; overflow: auto; }</style>
