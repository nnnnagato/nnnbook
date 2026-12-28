import '@fontsource/averia-serif-libre/latin-400.css'
import '@fontsource/averia-serif-libre/latin-400-italic.css'
import '@fontsource/averia-serif-libre/latin-300.css'
import '@fontsource-variable/figtree/index.css'
import '@fontsource-variable/literata/index.css'
import './app.css'
import { mount } from 'svelte'
import App from './App.svelte'
import { isNative } from './lib/api.js'

mount(App, { target: document.getElementById('app') })
if (import.meta.env.PROD && !isNative && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
