import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTheme } from '../src/assets.js'
import { latestTheme } from '../src/release.js'
import { styleResponse } from '../src/style.js'

const local = loadTheme()
const path = '/styles/dark/111827-1f2937-3b82f6-f9fafb/8/system/standard/proxmox-tweaks.user.css'

test('only valid GETs fetch the shared release and preserve custom settings', async t => {
  t.mock.timers.enable({ apis: ['Date'] })
  const urls = []
  const theme = latestTheme(local, async url => {
    urls.push(url)
    return Response.json(
      urls.length === 1 ? { ...local, version: '9.8.7', rules: '/* released */' } : {},
    )
  })
  assert.equal((await styleResponse(theme, path, 'HEAD')).status, 200)
  assert.equal((await styleResponse(theme, '/invalid', 'GET')).status, 404)
  assert.equal(urls.length, 0)
  const css = await (await styleResponse(theme, path, 'GET')).text()
  assert.match(css, /@version +9\.8\.7/)
  assert.match(css, /released/)
  assert.match(css, /--pt-radius: 8px/)
  assert.match(css, /--pt-bg: #111827/)
  await theme()
  assert.deepEqual(urls, [
    'https://github.com/imdevarsh/proxmox-tweaks/releases/latest/download/theme.json',
  ])
  t.mock.timers.tick(300001)
  assert.equal((await theme()).version, '9.8.7')
  assert.equal(urls.length, 2)
})

test('missing release falls back locally and retries', async t => {
  t.mock.timers.enable({ apis: ['Date'] })
  let calls = 0
  const theme = latestTheme(local, async () =>
    ++calls === 1
      ? new Response(null, { status: 404 })
      : Response.json({ ...local, version: '2.0.0' }),
  )
  assert.equal(await theme(), local)
  assert.equal(await theme(), local)
  t.mock.timers.tick(60001)
  assert.equal((await theme()).version, '2.0.0')
})
