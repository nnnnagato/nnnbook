import { isNative } from './api.js'
export { isIOS, system } from './platform.js'

export const installed = isNative || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

export const install = $state({ prompt: null })
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install.prompt = e })
addEventListener('appinstalled', () => { install.prompt = null })
