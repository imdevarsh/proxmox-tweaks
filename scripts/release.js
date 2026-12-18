import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { zipSync } from 'fflate'
import { files, loadTheme, read } from '../src/assets.js'
import { usercss } from '../src/style.js'

const theme = loadTheme()
const {
  values: { tag },
} = parseArgs({ options: { tag: { type: 'string' } } })
if (tag !== undefined && tag !== 'v' + theme.version)
  throw new Error(`Tag ${tag} does not match package version ${theme.version}`)

// Changesets prepends each release under a level-two version heading.
const [heading, ...body] = read('CHANGELOG.md').toString().split(/^## /m)[1]?.split(/\r?\n/) ?? []
const notes = body.join('\n').trim()
if (heading !== theme.version || !notes)
  throw new Error(`Missing changelog entry for ${theme.version}`)

const name = 'proxmox-tweaks-' + theme.version
const sources = [
  'CHANGELOG.md',
  '.changeset/config.json',
  '.changeset/README.md',
  'README.md',
  'docs/studio.png',
  'src/proxmox.css',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'src/assets.js',
  'scripts/build.js',
  'scripts/release.js',
  'src/server.js',
  'src/release.js',
  'tests/release.test.js',
  'src/style.js',
  'tests/style.test.js',
  'src/worker.js',
  'cloudflare.config.ts',
  'wrangler.config.ts',
  'wrangler.jsonc',
  ...[...files.keys()].map(file => 'public/' + file),
]
if (existsSync('LICENSE')) sources.push('LICENSE')
const archive = Object.fromEntries(sources.map(path => [name + '/' + path, read(path)]))
const artifacts = {
  'theme.json': JSON.stringify(theme),
  [name + '.zip']: zipSync(archive),
  'proxmox-tweaks.user.css': usercss(
    theme,
    theme.variants.Aurora,
    12,
    'geist',
    'standard',
    'auto',
    theme.presets.Aurora,
  ),
}
mkdirSync('dist', { recursive: true })
writeFileSync(
  'dist/RELEASE.md',
  '**In most cases, you should install Proxmox Tweaks from [the website](https://proxmox-tweaks.devarsh.me/).**\n\n' +
    notes +
    '\n',
)
let sums = ''
for (const [file, data] of Object.entries(artifacts)) {
  writeFileSync('dist/' + file, data)
  sums += createHash('sha256').update(data).digest('hex') + '  ' + file + '\n'
}
writeFileSync('dist/SHA256SUMS', sums)
