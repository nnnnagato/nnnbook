export const isNative = '__TAURI_INTERNALS__' in globalThis
export const clientId = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('')
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('')

export const session = {
  get token() { return localStorage.getItem('token') },
  set token(t) { t ? localStorage.setItem('token', t) : localStorage.removeItem('token') },
  // En la web el servidor es el mismo que sirve la página; en las apps se elige.
  get server() { return isNative ? localStorage.getItem('server') ?? '' : '' },
  set server(s) { localStorage.setItem('server', s) },
}
export const url = path => path?.startsWith('/api/') ? session.server + path : path

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status }
  /** Sin respuesta del servidor: se puede reintentar más tarde. */
  get offline() { return this.status === 0 || this.status === 502 && this.gateway || this.status === 503 || this.status === 504 }
}

let onLogout = () => {}
export const onSessionLost = f => { onLogout = f }

export async function request(method, path, body, opts = {}) {
  const headers = { 'x-client': clientId }
  const sent = session.token
  if (sent) headers.authorization = `Bearer ${sent}`
  if (body !== undefined && !(body instanceof Blob)) { headers['content-type'] = 'application/json'; body = JSON.stringify(body) }
  let res
  try {
    res = await fetch(`${session.server}/api${path}`, { method, headers, body, signal: opts.signal ?? (body instanceof Blob || opts.blob ? undefined : AbortSignal.timeout(['/login', '/register'].includes(path) ? 90000 : 20000)) }) // al entrar, el servidor puede estar despertando
  } catch (e) {
    if (opts.signal?.aborted) throw e
    throw new ApiError(0, 'Sin conexión con nnnbook')
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    const err = new ApiError(res.status, data?.error ?? 'El servidor no respondió bien. Inténtalo otra vez')
    err.gateway = !data
    if (res.status === 401 && sent && sent === session.token && path !== '/login') onLogout()
    throw err
  }
  return opts.blob ? res.blob() : res.json()
}
export const get = (path, opts) => request('GET', path, undefined, opts)
