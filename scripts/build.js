import { mkdirSync, writeFileSync } from 'node:fs'
import { files, loadTheme, read } from '../src/assets.js'

// Stage only public files. Never use the checkout as the static asset root.
mkdirSync('.generated/public', { recursive: true })
for (const file of files.keys()) writeFileSync('.generated/public/' + file, read('public/' + file))
writeFileSync('.generated/theme.json', JSON.stringify(loadTheme()))
writeFileSync(
  '.generated/public/_headers',
  '/*\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n',
)
