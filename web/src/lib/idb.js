// Almacén local: respuestas guardadas, cola de cambios y archivos de libros.
let dbp
const open = () => dbp ??= new Promise((ok, no) => {
  const r = indexedDB.open('nnnbook', 1)
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('files') }
  r.onsuccess = () => { r.result.onclose = () => { dbp = null }; ok(r.result) }
  r.onerror = () => { dbp = null; no(r.error) }
})
const begin = async (store, mode) => {
  try { return (await open()).transaction(store, mode) }
  // iOS puede cerrar la conexión mientras la app está en segundo plano.
  catch { dbp = null; return (await open()).transaction(store, mode) }
}
const run = async (store, mode, f) => {
  const tx = await begin(store, mode)
  return new Promise((ok, no) => {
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

// Safari no guarda Blob en navegación privada: los archivos se guardan como bytes.
const raw = store('files')
export const files = {
  ...raw,
  get: async k => {
    const v = await raw.get(k)
    if (!v?.bytes) return v
    return v.name ? new File([v.bytes], v.name, { type: v.type }) : new Blob([v.bytes], { type: v.type })
  },
  set: async (k, blob) => raw.set(k, { bytes: await blob.arrayBuffer(), name: blob.name, type: blob.type }),
}
