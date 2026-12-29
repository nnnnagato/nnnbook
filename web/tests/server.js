import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
export async function serve(port, env = {}) {
  const data = mkdtempSync(join(tmpdir(), 'nnnbook-'))
  const bin = process.env.NNNBOOK_BIN ?? join(import.meta.dirname, '../../target/debug/nnnbook-server' + (process.platform === 'win32' ? '.exe' : ''))
  const p = spawn(bin, { cwd: join(import.meta.dirname, '../../server'), env: { ...process.env, PORT: port, NNNBOOK_HOST: '127.0.0.1', NNNBOOK_DATA: data, ...env }, stdio: 'inherit' })
  process.once('exit', () => p.kill())
  const base = `http://127.0.0.1:${port}`
  for (let i = 0; ; i++) { try { await fetch(base + '/api/health'); break } catch (e) { if (i > 60) throw e; await new Promise(r => setTimeout(r, 100)) } }
  return { base, data, stop: () => new Promise(r => { p.once('exit', () => { rmSync(data, { recursive: true, force: true }); r() }); p.kill() }) }
}
export const day = (n = 0) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
