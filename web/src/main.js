import '@fontsource/young-serif/400.css'
import '@fontsource-variable/atkinson-hyperlegible-next/index.css'
import '@fontsource-variable/literata/index.css'
import './app.css'
import { mount } from 'svelte'
import App from './App.svelte'
import { isNative } from './lib/api.js'

mount(App, { target: document.getElementById('app') })
if (import.meta.env.PROD && !isNative && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
