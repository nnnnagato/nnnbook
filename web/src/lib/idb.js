// Almacén local: respuestas guardadas, cola de cambios y archivos de libros.
let dbp
const open = () => dbp ??= new Promise((ok, no) => {
  const r = indexedDB.open('nnnbook', 1)
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('files') }
  r.onsuccess = () => ok(r.result)
  r.onerror = () => { dbp = null; no(r.error) }
})
const run = async (store, mode, f) => {
  const db = await open()
  return new Promise((ok, no) => {
    const tx = db.transaction(store, mode)
    const r = f(tx.objectStore(store))
    tx.oncomplete = () => ok(r?.result)
    tx.onerror = tx.onabort = () => no(tx.error)
  })
}
const store = name => ({
  get: k => run(name, 'readonly', s => s.get(k)).catch(() => undefined),
  set: (k, v) => run(name, 'readwrite', s => s.put(v, k)),
  del: k => run(name, 'readwrite', s => s.delete(k)).catch(() => {}),
  keys: () => run(name, 'readonly', s => s.getAllKeys()).catch(() => []),
  clear: () => run(name, 'readwrite', s => s.clear()).catch(() => {}),
})
export const kv = store('kv')
export const files = store('files')
