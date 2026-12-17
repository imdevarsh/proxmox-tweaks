import { test } from 'node:test'
import assert from 'node:assert/strict'
import { files, loadTheme, read } from './assets.js'
import { luminance, styleResponse } from './style.js'

const theme = loadTheme()
function path(colors = theme.presets.Aurora, radius = 12, font = 'geist', target = 'standard') {
  return `/styles/${colors.map(c => c.slice(1)).join('-')}/${radius}/${font}/${target}/proxmox-tweaks.user.css`
}

for (const [name, colors] of Object.entries(theme.presets)) {
  test(name + ' is self-contained and readable', async () => {
    const response = styleResponse(theme, path(colors), 'GET')
    assert.equal(response.status, 200)
    assert.match(response.headers.get('Content-Type'), /^text\/css/)
    const css = await response.text()
    assert.ok(css.startsWith('/* ==UserStyle=='))
    assert.ok(css.includes('@version      ' + theme.version + '\n'))
    assert.ok(css.includes('Proxmox VE • ' + name + ' theme'))
    assert.ok(css.includes('regexp("https://[^/]+:8006/.*")'))
    for (const color of colors) assert.ok(css.includes(color))
    assert.match(css, /data:font\/woff2;base64,/)
    assert.match(css, /data:image\/svg\+xml;base64,/)
    assert.doesNotMatch(css, /pt-icon\(|url\(["']?https?:\/\//)
    const [bg, panel, accent, text] = colors
    const fg = css.match(/--pt-on-accent: (#[a-f0-9]+);/)[1]
    for (const pair of [[bg, text], [panel, text], [accent, fg === '#fff' ? '#ffffff' : fg]]) {
      const [low, high] = pair.map(luminance).sort((a,b) => a-b)
      assert.ok((high + .05) / (low + .05) >= 4.5)
    }
  })
}
test('custom settings and hostname', async () => {
  const url = path(['#eeeeee', '#ffffff', '#123456', '#121212'], 0, 'mono', 'pve.example:8443')
  const css = await styleResponse(theme, url, 'GET').text()
  for (const token of ['url-prefix("https://pve.example:8443/")', 'color-scheme: light',
    '--pt-radius: 0px', '--pt-on-accent: #fff', 'ui-monospace']) assert.ok(css.includes(token))
  assert.doesNotMatch(css, /data:font/)
  assert.equal(css.split('{').length, css.split('}').length)
})
test('reject malformed paths, invalid options and writes', () => {
  for (const options of [[13], [0,'constructor'], [0,'mono','pve:65536'], [0,'mono','pve:0'],
    [0,'mono','pve") {} /*'], [0,'mono','bad%22']]) {
    assert.ok(styleResponse(theme, path(undefined, ...options), 'GET').status >= 400)
  }
  assert.equal(styleResponse(theme, path(), 'POST').status, 405)
  assert.equal(styleResponse(theme, path(), 'HEAD').body, null)
})
test('only named assets are public', () => {
  for (const name of ['.env', '..env.swp', '../.env', '.git/config', 'server.js', '%2eenv']) {
    assert.ok(!files.has(name))
    assert.equal(styleResponse(theme, '/' + name, 'GET').status, 404)
  }
  for (const [, name] of read('public/index.html').toString().matchAll(/(?:src|href)="\/([^"]+)"/g))
    assert.ok(files.has(name))
})

test('every preset has a legible counterpart of the opposite tone', () => {
  assert.deepEqual(Object.keys(theme.variants), Object.keys(theme.presets))
  for (const [name, [bg, panel, accent, text]] of Object.entries(theme.variants)) {
    assert.notEqual(luminance(panel) < .35, luminance(theme.presets[name][1]) < .35, name)
    const fg = luminance(accent) > .18 ? '#080808' : '#ffffff'
    for (const pair of [[bg, text], [panel, text], [accent, fg]]) {
      const [low, high] = pair.map(luminance).sort((a, b) => a - b)
      assert.ok((high + .05) / (low + .05) >= 4.5, name)
    }
  }
})

test('auto styles include both palettes, one font and one ruleset', async () => {
  const light = path(theme.presets.Glacier).split('/')[2]
  const url = path(theme.presets.Midnight).replace('/styles/', '/styles/auto/' + light + '/')
  const css = await styleResponse(theme, url, 'GET').text()
  for (const token of ['Glacier / Midnight', '#f1f5fb', '#10101d', 'theme-proxmox-dark.css',
    '@media (prefers-color-scheme: dark)', ':not([media])']) assert.ok(css.includes(token))
  assert.equal(css.split('@font-face').length, 2)
  assert.equal(css.split(theme.rules).length, 2)
  assert.equal(css.split('{').length, css.split('}').length)
  for (const bad of [url.replace('auto', 'light'), url.replace(light + '/', ''), url.replace('auto', 'wrong')])
    assert.ok(styleResponse(theme, bad, 'GET').status >= 400)
})

test('fixed appearances ignore Proxmox and OS preferences', async () => {
  for (const tone of ['light', 'dark']) {
    const url = path().replace('/styles/', '/styles/' + tone + '/')
    const css = await styleResponse(theme, url, 'GET').text()
    assert.ok(css.includes('color-scheme: ' + tone))
    assert.doesNotMatch(css, /theme-proxmox-dark|prefers-color-scheme/)
  }
})
