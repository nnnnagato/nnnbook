// Animaciones: manda lo que la persona elige en este dispositivo; si no ha elegido, lo que pide su sistema.
const os = matchMedia('(prefers-reduced-motion: reduce)')
const saved = () => { try { return localStorage.getItem('motion') } catch { return null } }
export const M = $state({ choice: saved(), os: os.matches })
os.addEventListener('change', () => { M.os = os.matches })
/** `account` es el ajuste guardado en la cuenta. */
export const moves = (account = true) => M.choice ? M.choice === 'on' : account && !M.os
export function chooseMotion(on) {
  M.choice = on ? 'on' : 'off'
  try { localStorage.setItem('motion', M.choice) } catch { /* sin almacenamiento vale para esta visita */ }
  document.documentElement.dataset.motion = on ? 'full' : 'soft'
}
