const $ = (selector) => document.querySelector(selector)
const all = (selector) => [...document.querySelectorAll(selector)]
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="/icons.svg#${name}"/></svg>`
all('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)))

const [presets, variants] = await Promise.all(
  ['presets', 'variants'].map(key => fetch('/' + key + '.json').then(r => r.json()))
)
const names = Object.keys(presets)
const colorKeys = ['Background', 'Surface', 'Accent', 'Text']
const hex = /^#[0-9a-f]{6}$/i
const fonts = {
  geist: 'Geist, system-ui, sans-serif',
  system: 'system-ui, sans-serif',
  inter: 'Inter, system-ui, sans-serif',
  mono: 'ui-monospace, monospace',
}
const initial = { radius: 12, font: 'geist', target: 'standard', policy: 'auto', active: 'dark', linked: true }
let state

function luminance(color) {
  const [r, g, b] = color
    .slice(1)
    .match(/../g)
    .map((c) => {
      const n = parseInt(c, 16) / 255
      return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
    })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const scheme = (colors) => (luminance(colors[1]) < 0.35 ? 'dark' : 'light')
function validHost(value) {
  if (!/^[a-z0-9][a-z0-9.-]*(?::[0-9]{1,5})?$/.test(value)) return false
  const [host, port] = value.split(':')
  return host.length <= 253 && (!port || (+port > 0 && +port < 65536))
}
function palette(name, tone) {
  const colors = scheme(presets[name]) === tone ? presets[name] : variants[name]
  return { name, colors: [...colors] }
}
const current = () => state[state.active]
const other = () => state.active === 'dark' ? 'light' : 'dark'
function validPalette(value) {
  return names.includes(value?.name) && Array.isArray(value.colors) && value.colors.length === 4 &&
    value.colors.every(c => typeof c === 'string' && hex.test(c) && c.toLowerCase() === c)
}
function restore() {
  try {
    const input = location.hash.slice(1) || localStorage.getItem('theme') || ''
    const data = JSON.parse(decodeURIComponent(input))
    const { radius, font, target } = data
    if (typeof font === 'string' && Object.hasOwn(fonts, font) &&
        Number.isInteger(radius) && radius >= 0 && radius <= 12 &&
        typeof target === 'string' && validHost(target)) {
      // A previously saved single palette should keep its original appearance.
      if (validPalette(data)) {
        const active = scheme(data.colors)
        const opposite = active === 'light' ? 'dark' : 'light'
        return { radius, font, target, active, policy: active, linked: true,
          [active]: {name: data.name, colors: data.colors}, [opposite]: palette(data.name, opposite) }
      }
      const {light, dark, active, policy, linked} = data
      if (validPalette(light) && validPalette(dark) && ['light', 'dark'].includes(active) &&
          (policy === 'auto' || policy === active) && typeof linked === 'boolean') {
        return {radius, font, target, active, policy, linked,
          light: {name: light.name, colors: light.colors}, dark: {name: dark.name, colors: dark.colors}}
      }
    }
  } catch {
    /* Invalid links and private browsing use the first preset. */
  }
  return { ...initial, light: palette(names[0], 'light'), dark: palette(names[0], 'dark') }
}

// Each palette gets its own layered landscape, including highlights along the ridges.
function artwork([bg, , accent], i) {
  if (i === 0 && state.active === 'dark') return '<img class="art" src="/aurora.svg" alt="">'
  const ridges = [
    [
      'M-5 55 C40 65 76 0 125 20 S175 2 210 3',
      'M-5 89 C55 75 63 35 120 42 S170 15 210 18',
      'M-5 100 C85 95 112 40 149 54 S190 36 210 42',
    ],
    [
      'M-5 12 C47 -9 70 70 125 33 S185 5 210 9',
      'M-5 21 C30 11 83 94 141 51 S180 35 210 28',
      'M-5 55 C51 27 72 118 153 71 S180 56 210 52',
    ],
    ['M-5 15 C77 74 98 -23 210 24', 'M-5 50 C87 90 110 -8 210 44', 'M-5 50 C100 130 120 7 210 65'],
    ['M-5 40 Q44 -8 90 34 T210 12', 'M-5 55 Q55 8 102 48 T210 30', 'M-5 70 Q64 28 105 64 T210 50'],
  ][(i + 3) % 4]
  const light = state.active === 'light'
  const shade = light ? '#1e293b' : bg
  const id = 'art' + i
  const mix = (a, b, n) => 'color-mix(in srgb,' + a + ' ' + n + '%,' + b + ')'
  const gradients = light
    ? [
        [mix(accent, bg, 38), bg, 'white'],
        [mix(accent, bg, 18), mix(accent, bg, 44), mix(accent, bg, 65)],
        [mix(accent, bg, 72), accent, mix(accent, shade, 75)],
        [mix(accent, shade, 83), mix(accent, shade, 57), mix(accent, shade, 38)],
      ]
    : [
        [mix(accent, bg, 28), mix(accent, bg, 88), mix(accent, 'white', 55)],
        [mix(accent, 'white', 70), accent, mix(accent, shade, 55)],
        [mix(accent, shade, 78), mix(accent, shade, 42), mix(accent, shade, 14)],
        [mix(accent, shade, 38), mix(accent, shade, 14), shade],
      ]
  return `<svg class="art" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
    <defs>${gradients.map((stops, j) => `<linearGradient id="${id}-${j}" x1="0" x2="${j % 2 ? '20%' : '65%'}" y1="0" y2="100%">${stops.map((stop, k) => `<stop offset="${k / 2}" stop-color="${stop}"/>`).join('')}</linearGradient>`).join('')}</defs>
    <rect width="200" height="100" fill="url(#${id}-0)"/>
    ${ridges.map((d, j) => `<path d="${d} V110 H-5Z" fill="url(#${id}-${j + 1})" stroke="#fff" stroke-opacity=".2" stroke-width=".6"/>`).join('')}
  </svg>`
}

function renderCards() {
  if ($('#cards').dataset.mode === state.active) return
  $('#cards').dataset.mode = state.active
  $('#cards').innerHTML = names
    .map((name, i) => {
      const { colors } = palette(name, state.active)
      const tone = state.active
      return `<button class="card" data-mode="${tone}" aria-label="${name} (${tone})">
      <span class="picture">${artwork(colors, i)}
        <span class="chips">${colors.map((c) => `<span style="background:${c}"></span>`).join('')}</span>
        <span class="tick">${icon('check')}</span>
      </span>
      <span class="card-label">${name}${icon(tone === 'dark' ? 'moon' : 'sun')}</span>
    </button>`
    })
    .join('')
  all('.card').forEach((card, i) => {
    card.onclick = () => {
      state[state.active] = palette(names[i], state.active)
      if (state.linked) state[other()] = palette(names[i], other())
      render()
    }
  })
}
$('#policy').onchange = e => {
  state.policy = e.target.value
  if (state.policy !== 'auto') state.active = state.policy
  render()
}
all('.filters button').forEach(btn => btn.onclick = () => {
  state.active = btn.dataset.mode
  render()
})
$('#linked').onchange = e => {
  state.linked = e.target.checked
  if (state.linked && current().name !== state[other()].name)
    state[other()] = palette(current().name, other())
  render()
}
function edit(on) {
  $('#gallery').hidden = on
  $('#editor').hidden = !on
  $('#presets').setAttribute('aria-pressed', !on)
  $('#customize').setAttribute('aria-pressed', on)
}
$('#presets').onclick = () => edit(false)
$('#customize').onclick = () => edit(true)
$('#colors').innerHTML = colorKeys
  .map(
    (key) => `<div class="row">
  <label for="${key}">${key}</label>
  <div class="color"><input type="color" id="${key}"><input type="text" maxlength="7" aria-label="${key} hex" spellcheck="false"></div>
</div>`,
  )
  .join('')
all('.color').forEach((field, i) => {
  const [picker, input] = field.children
  picker.oninput = () => {
    current().colors[i] = picker.value
    render()
  }
  input.oninput = () => {
    const value = '#' + input.value.replace(/^#/, '')
    if (hex.test(value)) {
      current().colors[i] = value.toLowerCase()
      render()
    }
  }
  input.onblur = () => (input.value = current().colors[i])
  input.onkeydown = (e) => {
    if (e.key === 'Enter') input.blur()
  }
})
$('#radius').oninput = (e) => {
  state.radius = Number(e.target.value)
  render()
}
$('#font').onchange = (e) => {
  state.font = e.target.value
  render()
}
$('#reset').onclick = () => {
  state[state.active] = palette(current().name, state.active)
  state.font = initial.font
  state.radius = initial.radius
  render()
}
const host = $('#host')
function changeHost() {
  const custom = $('#target').value === 'custom'
  $('#address').hidden = !custom
  const value = host.value
    .trim()
    .toLowerCase()
    .replace(/^https:\/\//, '')
    .replace(/\/$/, '')
    .replace(/:443$/, '')
  const invalid = custom && (!validHost(value) || value === 'standard')
  host.setCustomValidity(invalid ? 'Enter a valid HTTPS hostname and optional port.' : '')
  if (!invalid) state.target = custom ? value : 'standard'
  render()
}
$('#target').onchange = changeHost
host.oninput = changeHost
function ready() {
  if (host.validity.valid) return true
  if ($('#instructions').open) $('#instructions').close()
  edit(true)
  host.reportValidity()
  return false
}
all('.install').forEach(
  (link) =>
    (link.onclick = (e) => {
      if (!ready()) return e.preventDefault()
      if (state.target !== 'standard' && !confirm(
        'Send ' + state.target + ' to this studio for installation and updates? Cancel and use View CSS to keep it private.'
      )) e.preventDefault()
    }),
)

// The studio follows the selected theme until the user chooses an appearance.
let appearance
try {
  appearance = localStorage.getItem('appearance')
} catch {
  /* Private browsing can disable storage. */
}

function paintStudio() {
  const light = (appearance || state.active) === 'light'
  document.documentElement.classList.toggle('light', light)
  const button = $('#appearance')
  button.title = light ? 'Use dark studio' : 'Use light studio'
  button.setAttribute('aria-label', button.title)
  button.innerHTML = icon(light ? 'moon' : 'sun')
}

$('#appearance').onclick = () => {
  appearance = document.documentElement.classList.contains('light') ? 'dark' : 'light'
  try {
    localStorage.setItem('appearance', appearance)
  } catch {
    /* The choice still applies to this session. */
  }
  paintStudio()
}

function render() {
  paintStudio()
  renderCards()
  const { radius, font, target, policy, active } = state
  const { name, colors } = current()
  $('#policy').value = policy
  $('#pair').hidden = policy !== 'auto'
  $('#linked').checked = state.linked
  for (const button of all('.filters button')) {
    const tone = button.dataset.mode
    button.setAttribute('aria-pressed', tone === active)
    button.setAttribute('aria-label', 'Edit ' + tone + ' theme')
    button.querySelector('span').textContent = state[tone].name
  }
  const base = palette(name, active).colors
  const custom =
    radius !== initial.radius || font !== initial.font || colors.some((c, i) => c !== base[i])
  const [bg, panel, accent, text] = colors
  const light = active === 'light'
  const style = $('.frame').style
  for (const [key, val] of Object.entries({
    bg,
    panel,
    accent,
    text,
    radius: radius + 'px',
    font: fonts[font],
    on: luminance(accent) > 0.18 ? '#080808' : 'white',
    green: light ? '#13815c' : '#42d49b',
    secondary: light ? '#8056d5' : '#ad91ff',
  }))
    style.setProperty('--' + key, val)
  $('.frame').classList.toggle('aurora', name === 'Aurora' && !light)
  $('#theme').textContent = custom ? name + ' · Custom' : name
  $('#accent').style.background = accent
  $('#mode').textContent = light ? 'Light theme' : 'Dark theme'
  $('#base').textContent = name
  all('.card').forEach((el, i) => el.setAttribute('aria-pressed', names[i] === name))
  all('.color').forEach((el, i) => {
    el.firstElementChild.value = colors[i]
    if (el.lastElementChild !== document.activeElement) el.lastElementChild.value = colors[i]
  })
  $('#warning').hidden = [bg, panel].every((c) => {
    const a = luminance(c) + 0.05,
      b = luminance(text) + 0.05
    return Math.max(a / b, b / a) >= 4.5
  })
  $('#radius').value = radius
  $('output').textContent = radius + 'px'
  $('#font').value = font
  const encode = tone => state[tone].colors.map(c => c.slice(1)).join('-')
  const palettes = policy === 'auto' ? encode('light') + '/' + encode('dark') : encode(active)
  const path = `/styles/${policy}/${palettes}/${radius}/${font}/${target}/proxmox-tweaks.user.css`
  for (const el of all('.install')) el.href = path
  const data = encodeURIComponent(JSON.stringify(state))
  try {
    localStorage.setItem('theme', data)
  } catch {
    /* Storage is optional. */
  }
  if (location.hash) history.replaceState(null, '', '#' + sharedTheme())
}
function sharedTheme() {
  return encodeURIComponent(JSON.stringify({ ...state, target: 'standard' }))
}
function load() {
  state = restore()
  $('#target').value = state.target === 'standard' ? 'standard' : 'custom'
  $('#address').hidden = state.target === 'standard'
  host.value = state.target === 'standard' ? '' : state.target
  host.setCustomValidity('')
  render()
}
window.onhashchange = load
load()

let notice
function toast(message) {
  $('#toast').textContent = message
  $('#toast').hidden = false
  clearTimeout(notice)
  notice = setTimeout(() => ($('#toast').hidden = true), 2300)
}
async function copy(value, message) {
  try {
    await navigator.clipboard.writeText(value)
    toast(message)
  } catch {
    window.prompt('Copy to clipboard', value)
  }
}
$('#share').onclick = () => {
  if (ready())
    copy(location.origin + location.pathname + '#' + sharedTheme(), 'Theme link copied')
}
$('#guide').onclick = () => $('#instructions').showModal()
$('#code').onclick = async () => {
  if (!ready()) return
  const url = $('.install').href
  const target = state.target
  try {
    const res = await fetch(url.replace('/' + target + '/proxmox-tweaks.user.css', '/standard/proxmox-tweaks.user.css'))
    if (!res.ok) throw Error()
    let css = await res.text()
    if (url !== $('.install').href || !host.validity.valid) return
    if (target !== 'standard') {
      css = css.replace('regexp("https://[^/]+:8006/.*")', 'url-prefix("https://' + target + '/")')
    }
    $('#download').href = URL.createObjectURL(new Blob([css], { type: 'text/css' }))
    $('textarea').value = css
    $('#source').showModal()
  } catch {
    toast('Could not load the stylesheet. Please try again.')
  }
}
$('#source').onclose = () => URL.revokeObjectURL($('#download').href)
$('#copy').onclick = () => copy($('textarea').value, 'CSS copied')
for (const button of all('.close')) button.onclick = () => button.closest('dialog').close()
for (const dialog of all('dialog'))
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close()
  }

// A local illustration of common PVE components. No connections to the host.
const resources = [
  ['layers', 'Datacenter'],
  ['server', 'pve-01'],
  ['monitor', '100 (ubuntu)'],
  ['monitor', '101 (debian)'],
  ['box', '102 (docker)'],
  ['box', '103 (nginx)'],
  ['database', 'local (pve-01)'],
  ['hard-drive', 'local-lvm'],
  ['server', 'pve-02'],
  ['server', 'pve-03'],
]
const tasks = [
  ['14:32:08', 'pve-01', 'VM 100 - Start'],
  ['14:28:45', 'pve-01', 'CT 102 - Backup'],
  ['14:15:22', 'pve-02', 'VM 101 - Snapshot'],
  ['14:02:16', 'pve-01', 'CT 103 - Start'],
]
function table(headers, rows) {
  return `<table><thead><tr>${headers.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`
}
function chart(label, id, data) {
  const line = data.map((v, i) => `${i ? 'L' : 'M'}${(i * 300) / (data.length - 1)} ${100 - v}`).join(' ')
  return `<div class="chart panel ${id}"><b><em></em>${label}</b>
    <div class="plot">
      <div class="y"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div>
      <svg viewBox="0 0 300 100" preserveAspectRatio="none">
        <defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".48"/><stop offset="100%" stop-color="currentColor" stop-opacity=".03"/></linearGradient></defs>
        <path d="${line} V100 H0 Z" fill="url(#${id})"/>
        <path d="${line}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/>
      </svg>
      <div class="axis"><span>13:30</span><span>13:45</span><span>14:00</span><span>14:15</span><span>14:30</span></div>
    </div>
  </div>`
}
function dashboard() {
  const storage = $('#screen').value === 'Storage'
  const ok = `<span class="ok">${icon('circle-check')}OK</span>`
  const stats = storage
    ? [
        ['hard-drive', 'Total space', '500', 'GB', 100],
        ['database', 'Used', '124.5', 'GB', 25],
        ['layers', 'Available', '375.5', 'GB', 75],
      ]
    : [
        ['cpu', 'CPU usage', '24.8', '%', 25],
        ['memory-stick', 'Memory', '12.4', ' / 32 GB', 39],
        ['hard-drive', 'Disk usage', '68.2', '%', 68],
      ]
  const content = storage
    ? `<div class="panel volumes">${table(
        ['Volume', 'Format', 'Size'],
        [
          ['vm-100-disk-0', 'raw', '50 GB'],
          ['vm-101-disk-0', 'raw', '34.5 GB'],
          ['vm-102-disk-0', 'raw', '24 GB'],
          ['vm-103-disk-0', 'raw', '16 GB'],
        ],
      )}</div>`
    : `<div class="charts">
    ${chart('CPU usage', 'cpu', [18, 22, 20, 25, 28, 26, 32, 34, 30, 25, 28, 24, 27, 23, 28, 33, 32, 43, 46, 39, 42, 37, 45, 54, 72, 62, 58, 45, 42, 38, 43, 38, 34, 38, 28, 32, 25, 22, 28, 24, 27, 30, 29, 36, 40, 35, 39, 34, 32, 41, 49, 44, 57, 51, 47, 34, 38, 32, 27, 30, 25])}
    ${chart('Memory usage', 'ram', [36, 38, 38, 40, 39, 41, 45, 43, 40, 41, 43, 42, 47, 45, 49, 48, 49, 51, 55, 56, 54, 58, 54, 51, 50, 51, 49, 46, 48, 50, 55, 62, 60, 59, 57, 52, 53, 55, 55, 49, 47, 44, 46, 42, 40, 43, 45, 47, 49, 53, 54, 55, 53, 49, 45, 46, 44, 41, 40, 42, 39])}
  </div>`
  return `<div class="p-header">
      <strong class="p-logo">Proxmox VE</strong>
      <div class="p-search">${icon('search')} Search</div>
      <span class="p-button solid">${icon('monitor')} Create VM</span><span class="p-button">${icon('box')} Create CT</span>
      <span class="account">${icon('user')}root@pam ${icon('chevron-down')}</span>
    </div>
    <div class="p-body">
      <div class="tree"><div>Server View ${icon('chevron-down')}</div>
      ${resources
        .map(
          (
            [symbol, name],
            i,
          ) => `<div class="tree-row depth-${!i ? 0 : i === 1 || i > 7 ? 1 : 2} ${i === (storage ? 7 : 1) ? 'active' : ''}">
        ${i < 2 ? icon('chevron-down') : i > 7 ? icon('chevron-right') : ''}<span>${icon(symbol)}${i && i !== 5 && (i < 6 || i > 7) ? '<em></em>' : ''}</span>${name}</div>`,
        )
        .join('')}
      </div>
      <div class="p-main">
        <div class="p-title"><strong>${storage ? 'local-lvm' : 'pve-01'}</strong><span class="online"><em></em>Online</span>
          ${storage ? '' : `<span class="p-button">${icon('square-terminal')} Shell</span><span class="p-button">${icon('power')} Reboot</span>`}</div>
        <div class="p-tabs">${(storage ? ['Content', 'Summary', 'Permissions'] : ['Summary', 'Notes', 'Shell', 'System', 'Network', 'Disks']).map((t) => `<span>${t}</span>`).join('')}</div>
        <div class="stats">${stats
          .map(
            ([symbol, label, n, unit, percent]) => `<div class="stat panel">
          <div>${icon(symbol)}${label}</div><strong>${n}<small>${unit}</small></strong><div class="meter"><div style="width:${percent}%"></div></div>
        </div>`,
          )
          .join('')}</div>
        ${content}
      </div>
    </div>
    <div class="tasks"><div class="p-tabs"><span>Tasks</span><span>Cluster log</span></div>
      ${table(
        ['Start time ' + icon('arrow-down'), 'Node', 'User', 'Description', 'Status'],
        tasks.map(([t, n, d]) => [t, n, 'root@pam', d, ok]),
      )}
    </div>`
}
function screen() {
  const login = $('#screen').value === 'Login'
  $('#preview').setAttribute('aria-label', 'Simulated Proxmox ' + $('#screen').value)
  $('#preview').innerHTML = login
    ? `<div class="login panel"><strong class="p-logo">Proxmox VE Login</strong>
    <section class="login-fields">
      User name <div>root</div>Password <div>••••••••••</div>
      Realm <div>Linux PAM standard authentication ${icon('chevron-down')}</div>
      Language <div>English - English ${icon('chevron-down')}</div>
    </section>
    <span class="login-actions">Save User name <span class="p-button solid">Login</span></span></div>`
    : dashboard()
}
$('#screen').onchange = screen
screen()
function expand(on) {
  document.body.classList.toggle('expanded', on)
  const button = $('#expand')
  button.innerHTML = icon(on ? 'minimize-2' : 'maximize-2')
  button.title = on ? 'Exit expanded preview' : 'Expand preview'
  button.setAttribute('aria-label', button.title)
}
$('#expand').onclick = () => expand(!document.body.classList.contains('expanded'))
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') expand(false)
})
