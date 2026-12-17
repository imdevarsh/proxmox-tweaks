import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { zipSync } from 'fflate'
import { files, loadTheme, read } from './assets.js'
import { usercss } from './style.js'

const theme = loadTheme()
const name = 'proxmox-tweaks-' + theme.version
const sources = [
  'README.md', 'docs/studio.png', 'proxmox.css', 'package.json', 'pnpm-lock.yaml',
  'pnpm-workspace.yaml', 'assets.js', 'build.js', 'release.js', 'server.js', 'style.js',
  'style.test.js', 'worker.js', 'wrangler.jsonc', ...[...files.keys()].map(file => 'public/' + file),
]
const archive = Object.fromEntries(sources.map(path => [name + '/' + path, read(path)]))
const artifacts = {
  [name + '.zip']: zipSync(archive),
  'proxmox-tweaks.user.css': usercss(theme, theme.presets.Aurora, 12, 'geist', 'standard'),
}
mkdirSync('dist', {recursive: true})
let sums = ''
for (const [file, data] of Object.entries(artifacts)) {
  writeFileSync('dist/' + file, data)
  sums += createHash('sha256').update(data).digest('hex') + '  ' + file + '\n'
}
writeFileSync('dist/SHA256SUMS', sums)
