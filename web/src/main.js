import '@fontsource/rosarivo/400.css'
import '@fontsource/rosarivo/400-italic.css'
import '@fontsource/alegreya-sans/400.css'
import '@fontsource/alegreya-sans/500.css'
import '@fontsource/alegreya-sans/700.css'
import '@fontsource-variable/alegreya/index.css'
import './app.css'
import { mount } from 'svelte'
import App from './App.svelte'
import { isNative } from './lib/api.js'

mount(App, { target: document.getElementById('app') })
if (import.meta.env.PROD && !isNative && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
