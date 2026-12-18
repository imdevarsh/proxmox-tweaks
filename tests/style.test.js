import { runInNewContext } from 'node:vm'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { files, loadTheme, read } from '../src/assets.js'
import { normalizeHost, targetRule } from '../public/targets.js'
import { contrastRatio, luminance } from '../public/colors.js'
import { styleResponse } from '../src/style.js'

const theme = loadTheme()
function path(colors = theme.presets.Aurora, radius = 12, font = 'geist', target = 'standard') {
  return `/styles/${colors.map(c => c.slice(1)).join('-')}/${radius}/${font}/${target}/proxmox-tweaks.user.css`
}

function assertReadable([bg, panel, accent, text], fg, name) {
  assert.ok(contrastRatio(bg, text) >= 4.5, name)
  assert.ok(contrastRatio(panel, text) >= 4.5, name)
  assert.ok(contrastRatio(accent, fg === '#fff' ? '#ffffff' : fg) >= 4.5, name)
}

test('contrast ranges from identical colors to black and white', () => {
  assert.equal(contrastRatio('#123456', '#123456'), 1)
  assert.equal(contrastRatio('#000000', '#ffffff'), 21)
  assert.equal(contrastRatio('#ffffff', '#000000'), 21)
})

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
    const fg = css.match(/--pt-on-accent: (#[a-f0-9]+);/)[1]
    assertReadable(colors, fg, name)
  })
}
test('custom settings and hostname', async () => {
  const url = path(['#eeeeee', '#ffffff', '#123456', '#121212'], 0, 'mono', 'pve.example:8443')
  const css = await styleResponse(theme, url, 'GET').text()
  for (const token of [
    'url-prefix("https://pve.example:8443/")',
    'color-scheme: light',
    '--pt-radius: 0px',
    '--pt-on-accent: #fff',
    'ui-monospace',
  ])
    assert.ok(css.includes(token))
  assert.doesNotMatch(css, /data:font/)
  assert.equal(css.split('{').length, css.split('}').length)
})
test('reject malformed paths, invalid options and writes', () => {
  for (const options of [
    [13],
    [0, 'constructor'],
    [0, 'mono', 'pve:65536'],
    [0, 'mono', 'pve:0'],
    [0, 'mono', 'pve") {} /*'],
    [0, 'mono', 'bad%22'],
  ]) {
    assert.ok(styleResponse(theme, path(undefined, ...options), 'GET').status >= 400)
  }
  assert.equal(styleResponse(theme, path(), 'POST').status, 405)
  assert.equal(styleResponse(theme, path(), 'HEAD').body, null)
})
test('only named assets are public', () => {
  for (const name of ['.env', '..env.swp', '../.env', '.git/config', 'src/server.js', '%2eenv']) {
    assert.ok(!files.has(name))
    assert.equal(styleResponse(theme, '/' + name, 'GET').status, 404)
  }
  for (const [, name] of read('public/index.html')
    .toString()
    .matchAll(/(?:src|href)="\/([^"]+)"/g))
    assert.ok(files.has(name))
})

test('every preset has a legible counterpart of the opposite tone', () => {
  assert.deepEqual(Object.keys(theme.variants), Object.keys(theme.presets))
  for (const [name, [bg, panel, accent, text]] of Object.entries(theme.variants)) {
    assert.notEqual(luminance(panel) < 0.35, luminance(theme.presets[name][1]) < 0.35, name)
    const fg = luminance(accent) > 0.18 ? '#080808' : '#ffffff'
    assertReadable([bg, panel, accent, text], fg, name)
  }
})

test('auto styles include both palettes, one font and one ruleset', async () => {
  const light = path(theme.presets.Glacier).split('/')[2]
  const url = path(theme.presets.Midnight).replace('/styles/', '/styles/auto/' + light + '/')
  const css = await styleResponse(theme, url, 'GET').text()
  for (const token of [
    'Glacier / Midnight',
    '#f1f5fb',
    '#10101d',
    'theme-proxmox-dark.css',
    '@media (prefers-color-scheme: dark)',
    ':not([media])',
  ])
    assert.ok(css.includes(token))
  assert.equal(css.split('@font-face').length, 2)
  assert.equal(css.split(theme.rules).length, 2)
  assert.equal(css.split('{').length, css.split('}').length)
  for (const bad of [
    url.replace('auto', 'light'),
    url.replace(light + '/', ''),
    url.replace('auto', 'wrong'),
  ])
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

test('one installation covers exactly the selected machines, including private exports', async () => {
  const target = 'pve1.example.com,pve2.example.com,192.168.1.100:8443'
  const url = path(undefined, 12, 'system', target)
  const response = styleResponse(theme, url, 'GET')
  assert.equal(response.status, 200)
  assert.equal(styleResponse(theme, url, 'HEAD').status, 200)
  const css = await response.text()
  assert.ok(
    css.includes(
      '@-moz-document url-prefix("https://pve1.example.com/"), ' +
        'url-prefix("https://pve2.example.com/"), url-prefix("https://192.168.1.100:8443/") {',
    ),
  )
  assert.ok(!css.includes(targetRule('standard')))
  const base = await styleResponse(theme, path(undefined, 12, 'system'), 'GET').text()
  assert.equal(base.replace(targetRule('standard'), targetRule(target)), css)
})

test('normalize equivalent domains and reject malformed or duplicate lists', () => {
  assert.equal(normalizeHost(' HTTPS://PVE.example:443/ '), 'pve.example')
  assert.equal(normalizeHost('pve.example:08443'), 'pve.example:8443')
  for (const target of [
    'pve,pve',
    'pve,',
    ',pve',
    'a,,b',
    'a,b:65536',
    'a,b:0',
    'a,standard',
    'a,b:443',
    'a,b..example',
    'a,b/path',
  ]) {
    assert.ok(
      styleResponse(theme, path(undefined, 12, 'system', target), 'GET').status >= 400,
      target,
    )
  }
})

test('mixed protocols match exact origins and preserve private export rules', async () => {
  const target = 'pve.example,http~pve.example,http~192.168.1.100:8080'
  const css = await styleResponse(theme, path(undefined, 12, 'system', target), 'GET').text()
  assert.ok(
    css.includes(
      '@-moz-document url-prefix("https://pve.example/"), ' +
        'url-prefix("http://pve.example/"), url-prefix("http://192.168.1.100:8080/") {',
    ),
  )
  const base = await styleResponse(theme, path(undefined, 12, 'system'), 'GET').text()
  assert.equal(base.replace(targetRule('standard'), targetRule(target)), css)
  assert.equal(normalizeHost('HTTP://PVE.example:80/path?token=secret#tab'), 'http~pve.example')
  assert.equal(normalizeHost('pve.example:443', 'http'), 'http~pve.example:443')
  assert.equal(normalizeHost('https://pve.example:443/', 'http'), 'pve.example')
  assert.equal(normalizeHost('http://user:password@pve.example'), null)
  for (const bad of ['http~', 'ftp~pve', 'http~pve:0', 'http~pve,http~pve', 'http~http~pve']) {
    assert.ok(styleResponse(theme, path(undefined, 12, 'system', bad), 'GET').status >= 400)
  }
})

test('port 8006 coverage can be combined with custom HTTP and HTTPS hosts', async () => {
  const target = 'standard,pve.example,http~lab:8080'
  const response = styleResponse(theme, path(undefined, 12, 'system', target), 'GET')
  assert.equal(response.status, 200)
  const css = await response.text()
  assert.ok(
    css.includes(
      '@-moz-document regexp("https://[^/]+:8006/.*"), ' +
        'url-prefix("https://pve.example/"), url-prefix("http://lab:8080/") {',
    ),
  )
  const base = await styleResponse(theme, path(undefined, 12, 'system'), 'GET').text()
  assert.equal(base.replace(targetRule('standard'), targetRule(target)), css)
  for (const bad of ['', 'standard,', 'standard,standard', 'standard,pve,pve']) {
    assert.ok(styleResponse(theme, path(undefined, 12, 'system', bad), 'GET').status >= 400)
  }
})

test('studio sets appearance before loading CSS or waiting for presets', () => {
  const html = read('public/index.html').toString()
  const head = html.split('<link rel="stylesheet"')[0]
  const script = head.match(/<script>([\s\S]*?)<\/script>/)[1]
  const encode = theme => encodeURIComponent(JSON.stringify(theme))
  const light = encode({ active: 'light' })
  const dark = encode({ active: 'dark' })
  function firstPaint(storage, hash = '') {
    const classes = new Set()
    runInNewContext(script, {
      document: { documentElement: { classList: classes } },
      location: { hash },
      localStorage: { getItem: key => storage[key] },
    })
    return classes.has('light')
  }
  assert.equal(firstPaint({ appearance: 'light', theme: dark }), true)
  assert.equal(firstPaint({ appearance: 'dark' }, '#' + light), false)
  assert.equal(firstPaint({ theme: light }), true)
  assert.equal(firstPaint({ theme: light }, '#' + dark), false)
  assert.equal(firstPaint(null, '#' + light), true)
  assert.equal(firstPaint({ theme: encode({ colors: theme.presets.Glacier }) }), true)
  assert.equal(firstPaint(null), false)
  assert.equal(firstPaint({}, '#%'), false)
})

test('optional colors override each palette independently and preserve automatic slots', async () => {
  const base = 'ffffff-eeeeee-112233-111111'
  const url = `/styles/auto/${base}-a-121212-a-343434/${base}-565656-a-787878/8/system/standard/proxmox-tweaks.user.css`
  const response = styleResponse(theme, url, 'GET')
  assert.equal(response.status, 200)
  const [day, night] = (await response.text()).split(':root:has(body.x-body):has(')
  assert.match(day, /--pt-cpu: #112233;/)
  assert.match(day, /--pt-memory: #121212;/)
  assert.match(day, /--pt-disk: #13815c;/)
  assert.match(day, /--pt-line: #343434;/)
  assert.match(night, /--pt-cpu: #565656;/)
  assert.match(night, /--pt-memory: #ad91ff;/)
  assert.match(night, /--pt-disk: #787878;/)
  for (const suffix of ['-abc', '-a-a-a-a-a', '-12345', '--']) {
    assert.ok(styleResponse(theme, url.replace('-a-121212-a-343434', suffix), 'GET').status >= 400)
  }
})

test('advanced palette and layout survive installation without leaking overrides into dark mode', async () => {
  const base = 'ffffff-eeeeee-112233-111111'
  const extra = 'a-a-a-333333-444444-555555-666666-777777-888888-999999-aaaaaa-bbbbbb'
  const url = `/styles/auto/${base}-${extra}/${base}/8/system-022211/standard/proxmox-tweaks.user.css`
  const response = styleResponse(theme, url, 'GET')
  assert.equal(response.status, 200)
  const css = await response.text()
  const [day, night] = css.split(':root:has(body.x-body):has(')
  for (const [i, key] of [
    'border',
    'sidebar',
    'selection',
    'running',
    'stopped',
    'warn',
    'danger',
    'icons',
    'scroll',
  ].entries()) {
    assert.ok(day.includes(`--pt-${key}: #${(i + 3).toString(16).repeat(6)};`))
  }
  assert.ok(night.includes('--pt-border: initial;'))
  assert.ok(night.includes('--pt-selection: initial;'))
  for (const token of [
    'padding-block: 5px',
    'font-size: 14px',
    '0 5px 14px',
    'background: var(--pt-soft)',
    'nth-child(even)',
    'visibility: hidden',
  ])
    assert.ok(css.includes(token))
  for (const bad of ['022212', '032211', '00000', '0000000', '00000a'])
    assert.ok(styleResponse(theme, url.replace('022211', bad), 'GET').status >= 400)
  assert.ok(styleResponse(theme, url.replace(extra, extra + '-aaaaaa'), 'GET').status >= 400)
})

test('multiline tips size to content within the viewport', async () => {
  const css = await styleResponse(theme, path(), 'GET').text()
  const tip = css.split('.x-tip:has(.x-tip-body br) {')[1]?.split('}')[0]
  assert.match(tip, /width: max-content !important/)
  assert.match(tip, /max-width: calc\(100vw - 16px\) !important/)
  assert.match(tip, /\.x-tip-body\s*\{\s*width: auto !important;\s*height: auto !important/)
})

test('both tones define complete palettes with readable UI and distinct chart colours', () => {
  for (const group of [theme.presets, theme.variants]) {
    for (const [name, colors] of Object.entries(group)) {
      assert.equal(colors.length, 16, name)
      for (const color of colors) assert.match(color, /^#[0-9a-f]{6}$/, name)
      const [, panel, , text, cpu, memory, disk, , sidebar, selection] = colors
      assert.equal(new Set([cpu, memory, disk]).size, 3, name)
      for (const surface of [sidebar, selection]) {
        assert.ok(contrastRatio(text, surface) >= 4.5, name)
      }
      for (const color of [cpu, memory, disk, colors[15]]) {
        assert.ok(contrastRatio(color, panel) >= 3, name)
      }
      for (const color of colors.slice(10, 15)) {
        assert.ok(contrastRatio(color, panel) >= 4.5, name)
      }
    }
  }
})
