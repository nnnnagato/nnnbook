import * as pdfjs from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { shrink } from './convert.js'

pdfjs.GlobalWorkerOptions.workerSrc = worker
export const { TextLayer } = pdfjs
export async function openPdf(file) {
  const base = new URL('/pdf/', location.href).href
  try {
    return await pdfjs.getDocument({ data: await file.arrayBuffer(), cMapUrl: base + 'cmaps/', cMapPacked: true, standardFontDataUrl: base + 'standard_fonts/', wasmUrl: base + 'wasm/', isEvalSupported: false }).promise
  } catch (e) {
    console.error(e)
    throw new Error(e?.name === 'PasswordException' ? 'Este PDF tiene contraseña. Guárdalo sin ella y vuelve a añadirlo' : 'No se pudo abrir el PDF. El archivo puede estar dañado')
  }
}
export async function inspectPdf(file, guess) {
  const pdf = await openPdf(file)
  try {
    const { info } = await pdf.getMetadata().catch(() => ({ info: {} }))
    const page = await pdf.getPage(1)
    const w = page.getViewport({ scale: 1 }).width
    const viewport = page.getViewport({ scale: 600 / w })
    const canvas = Object.assign(document.createElement('canvas'), { width: viewport.width, height: viewport.height })
    await page.render({ canvas, viewport }).promise
    const cover = await new Promise(ok => canvas.toBlob(ok, 'image/jpeg', .85))
    const t = info?.Title?.trim()
    return { title: (t && !/^(untitled|microsoft word|sin t[íi]tulo)|\.(docx?|pdf|indd|qxd)$/i.test(t) ? t : guess).slice(0, 290), author: (info?.Author ?? '').slice(0, 290), lang: '', description: '', pages: pdf.numPages, cover: cover && await shrink(cover) }
  } finally { pdf.destroy?.() }
}
