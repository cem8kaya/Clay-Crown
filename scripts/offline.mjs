import { build } from 'vite'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'

// The standard build keeps assets cacheable. The offline edition also runs
// from file:// without module imports, a fetch call or an HTTP server.
const { output } = await build({
  configFile: false,
  base: './',
  logLevel: 'error',
  build: {
    write: false,
    modulePreload: false,
    assetsInlineLimit: 1_000_000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const code = output.find((f) => f.type === 'chunk' && f.isEntry).code
const css = output.find((f) => f.fileName.endsWith('.css')).source
const html = output.find((f) => f.fileName === 'index.html').source
const data = (path, mime) => 'data:' + mime + ';base64,' + readFileSync('public/' + path, 'base64')
const skin = css
  .replaceAll('../rulers.webp', data('rulers.webp', 'image/webp'))
  .replaceAll('../scenes.webp', data('scenes.webp', 'image/webp'))
  .replaceAll('../sea.webp', data('sea.webp', 'image/webp'))
  .replaceAll('../academy.webp', data('academy.webp', 'image/webp'))
  .replaceAll('../council.webp', data('council.webp', 'image/webp'))
  .replaceAll('../empire.webp', data('empire.webp', 'image/webp'))
  .replaceAll('../paper.png', data('paper.png', 'image/png'))
  .replaceAll('../city.webp', data('city.webp', 'image/webp'))
  .replaceAll('../egypt.webp', data('egypt.webp', 'image/webp'))
  .replaceAll('../hatti.webp', data('hatti.webp', 'image/webp'))
if (/url\((?!["']?data:)/.test(skin)) throw Error('CSS references a non-inline asset')
const licenses = readdirSync('public/licenses')
  .map((name) => name + '\n' + readFileSync('public/licenses/' + name, 'utf8'))
  .join('\n\n')
const file = html
  .replace(/<script .*src="[^"]+".*<\/script>/, '')
  .replaceAll('./sun.svg', data('sun.svg', 'image/svg+xml'))
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + skin + '</style>')
  .replace(
    '</body>',
    () =>
      '<script type="text/plain" id="licenses">' +
      licenses +
      '</script>\n<script type="module">' +
      code.replaceAll('</script', '<\\/script') +
      '</script>\n</body>',
  )
writeFileSync('Mesopotamia-v1.1.0.html', file)
console.log('Çevrimdışı sürüm hazır · Mesopotamia-v1.1.0.html')
