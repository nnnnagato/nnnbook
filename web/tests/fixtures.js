import { strToU8, zipSync } from 'fflate'
const P = 'El murciélago veloz comía feliz cardillo mientras la cigüeña tocaba el saxofón detrás del palenque. '
const long = P.repeat(12)
const x = s => strToU8(s)
export const epub = script => zipSync({
  mimetype: [x('application/epub+zip'), { level: 0 }],
  'META-INF/container.xml': x('<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="c.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
  'c.opf': x('<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="i"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="i">x</dc:identifier><dc:title>Prueba EPUB</dc:title><dc:language>es</dc:language><dc:creator>Nadie</dc:creator></metadata><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml" properties="scripted"/><item id="n" href="n.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine><itemref idref="a"/></spine></package>'),
  'n.xhtml': x('<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol><li><a href="a.xhtml">Uno</a></li></ol></nav></body></html>'),
  'a.xhtml': x(`<html xmlns="http://www.w3.org/1999/xhtml"><head><title>a</title>${script}</head><body><h1>Uno</h1><p>${long}</p><img src="nada" onerror="top.HACKED=1"/></body></html>`),
})
export const novel = () => {
  const ch = Array.from({ length: 10 }, (_, i) => i + 1), body = Array.from({ length: 30 }, (_, i) => `<p>${i % 7 ? '' : 'Dulcinea miraba la ventana. '}Era el día ${i + 1}. ${P.repeat(4)}</p>`).join('')
  return zipSync({
    mimetype: [x('application/epub+zip'), { level: 0 }],
    'META-INF/container.xml': x('<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="c.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
    'c.opf': x(`<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="i"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="i">novela</dc:identifier><dc:title>Novela larga</dc:title><dc:language>es</dc:language><dc:creator>Nadie</dc:creator></metadata><manifest>${ch.map(c => `<item id="c${c}" href="c${c}.xhtml" media-type="application/xhtml+xml"/>`).join('')}<item id="n" href="n.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine>${ch.map(c => `<itemref idref="c${c}"/>`).join('')}</spine></package>`),
    'n.xhtml': x(`<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol>${ch.map(c => `<li><a href="c${c}.xhtml">Parte ${c}</a></li>`).join('')}</ol></nav></body></html>`),
    ...Object.fromEntries(ch.map(c => [`c${c}.xhtml`, x(`<html xmlns="http://www.w3.org/1999/xhtml"><head><title>${c}</title></head><body><h1>Parte ${c}</h1>${body}</body></html>`)])),
  })
}
const docx = zipSync({
  '[Content_Types].xml': x('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
  '_rels/.rels': x('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
  'word/document.xml': x(`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${long}</w:t></w:r></w:p></w:body></w:document>`),
})
const odt = zipSync({ 'content.xml': x(`<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:text><text:h text:outline-level="1">Uno</text:h><text:p>${long}</text:p></office:text></office:body></office:document-content>`) })
const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), c => c.charCodeAt(0))
export const files = {
  'docx.docx': docx, 'odt.odt': odt,
  'rtf.rtf': x(String.raw`{\rtf1\ansi El murci\'e9lago veloz\par}`),
  'txt.txt': Uint8Array.from([...`CAPÍTULO I\n\n${long}`].map(c => c.charCodeAt(0))), // Latin-1, como muchos .txt antiguos
  'md.md': x(`# Uno\n\n${long}`),
  'html.html': x(`<title>Prueba HTML</title><h1>Uno</h1><p>${long}</p><script>top.HACKED=1</script><img src=x onerror="top.HACKED=1">`),
  'fb2.fb2': x(`<?xml version="1.0" encoding="utf-8"?><FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0"><description><title-info><author><first-name>Ana</first-name><last-name>Gil</last-name></author><book-title>Prueba FB2</book-title><lang>es</lang></title-info></description><body><section><title><p>Uno</p></title><p>${long}</p></section></body></FictionBook>`),
  'cbz.cbz': zipSync({ '1.png': png, '2.png': png }),
  'script.epub': epub('<script>top.HACKED=1</script>'),
}

// El paginador de foliate-js avisa así cuando se cierra un libro mientras aún se está midiendo.
export const closing = e => /paginator-/.test(e.stack ?? '') && /documentElement|docBackground|'style' of|getComputedStyle/.test(e.message)
