import { readFileSync } from 'node:fs'

export const files = new Map([
  ['colors.js', 'text/javascript'],
  ['targets.js', 'text/javascript'],
  ['index.html', 'text/html'],
  ['studio.css', 'text/css'],
  ['studio.js', 'text/javascript'],
  ['variants.json', 'application/json'],
  ['presets.json', 'application/json'],
  ['icons.svg', 'image/svg+xml'],
  ['logo.svg', 'image/svg+xml'],
  ['aurora.svg', 'image/svg+xml'],
  ['geist.woff2', 'font/woff2'],
  ['geist-LICENSE.txt', 'text/plain'],
  ['lucide-LICENSE.txt', 'text/plain'],
])

export const read = path => readFileSync(new URL('../' + path, import.meta.url))
const text = name => read('public/' + name).toString()

// Embed the assets once at startup or build time. Installed styles work offline.
export function loadTheme() {
  const symbols = new Map(
    [...text('icons.svg').matchAll(/<symbol id="([^"]+)"[^>]*>(.*?)<\/symbol>/gs)].map(
      ([, name, body]) => [name, body],
    ),
  )
  const css = read('src/proxmox.css')
    .toString()
    .replace(/pt-icon\(([a-z0-9-]+)\)/g, (_, name) => {
      if (!symbols.has(name)) throw Error('Unknown icon ' + name)
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" ' +
        'fill="none" stroke="black" stroke-width="1.85" stroke-linecap="round" ' +
        'stroke-linejoin="round">' +
        symbols.get(name) +
        '</svg>'
      return 'url("data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64') + '")'
    })
  return {
    version: JSON.parse(read('package.json')).version,
    presets: JSON.parse(text('presets.json')),
    variants: JSON.parse(text('variants.json')),
    rules: css + '\n/* ' + text('lucide-LICENSE.txt') + ' */\n',
    geist: `
/* ${text('geist-LICENSE.txt')} */
@font-face {
  font-family: "PT Geist";
  src: url("data:font/woff2;base64,${read('public/geist.woff2').toString('base64')}") format("woff2");
  font-weight: 100 900;
  font-display: swap;
}
`,
  }
}
