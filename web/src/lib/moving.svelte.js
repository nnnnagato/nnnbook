const saved = () => { try { return localStorage.getItem('motion') } catch { return null } }
export const M = $state({ choice: saved() })
export const moves = (account = true) => M.choice ? M.choice === 'on' : account
export function chooseMotion(on) {
  M.choice = on ? 'on' : 'off'
  try { localStorage.setItem('motion', M.choice) } catch { /* sin almacenamiento vale para esta visita */ }
  document.documentElement.dataset.motion = on ? 'full' : 'soft'
}
