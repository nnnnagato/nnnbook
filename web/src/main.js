import '@fontsource-variable/gabarito'
import '@fontsource-variable/figtree'
import '@fontsource-variable/literata/index.css'
import './app.css'
import { mount } from 'svelte'
import App from './App.svelte'
import { isNative } from './lib/api.js'
import { installed } from './lib/device.svelte.js'

mount(App, { target: document.getElementById('app') })
if (import.meta.env.PROD && !isNative && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
if (installed) navigator.storage?.persist?.().catch(() => {})
