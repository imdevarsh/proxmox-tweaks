const fonts = {
  geist: '"PT Geist", system-ui, sans-serif',
  system: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  inter: 'Inter, "Segoe UI", system-ui, sans-serif',
  mono: 'ui-monospace, "Cascadia Mono", "Liberation Mono", monospace',
}
const rgb = color => color.slice(1).match(/../g).map(n => parseInt(n, 16))
export function luminance(color) {
  const [r, g, b] = rgb(color).map(n => {
    const x = n / 255
    return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4
  })
  return .2126 * r + .7152 * g + .0722 * b
}

function chartRotation(accent) {
  const [r, g, b] = rgb(accent)
  const max = Math.max(r, g, b)
  const delta = max - Math.min(r, g, b)
  if (delta <= .15 * max) return 140
  const hue = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta
  return Math.round((hue + 6) % 6 * 60) - 69
}

export function usercss(theme, colors, radius, font, target) {
  const [bg, panel, accent, text] = colors
  const name = Object.keys(theme.presets).find(k => theme.presets[k].join() === colors.join()) || 'Custom'
  const dark = luminance(panel) < .35
  const foreground = rgb(text)
  const line = '#' + rgb(panel).map((n, i) =>
    Math.round(.14 * foreground[i] + .86 * n).toString(16).padStart(2, '0')).join('')
  const rule = target === 'standard' ? 'regexp("https://[^/]+:8006/.*")' : `url-prefix("https://${target}/")`
  return `/* ==UserStyle==
@name         Proxmox Tweaks
@namespace    github.com/imdevarsh/proxmox-tweaks
@version      ${theme.version}
@homepageURL  https://github.com/imdevarsh/proxmox-tweaks
@description  Proxmox VE • ${name} theme
==/UserStyle== */

@-moz-document ${rule} {
:root:has(body.x-body) {
  color-scheme: ${dark ? 'dark' : 'light'} !important;
  --pt-line: ${line};
  --pt-chart-rotation: ${chartRotation(accent)}deg;
  --pt-field: ${dark ? 'var(--pt-bg)' : 'var(--pt-panel)'};
  --pt-shadow: ${dark ? 'rgb(0 0 0 / 30%)' : 'rgb(24 34 58 / 14%)'};
  --pt-memory: ${dark ? '#ad91ff' : '#8056d5'};
  --pt-disk: ${dark ? '#42d49b' : '#13815c'};
  --pt-bg: ${bg};
  --pt-panel: ${panel};
  --pt-accent: ${accent};
  --pt-text: ${text};
  --pt-on-accent: ${luminance(accent) > .18 ? '#080808' : '#fff'};
  --pt-radius: ${radius}px;
  --pt-font: ${fonts[font]};
  --pt-icon-filter: ${dark ? 'invert(.85) hue-rotate(180deg)' : 'none'};
  --pt-logo-filter: ${dark ? 'invert(1) hue-rotate(180deg)' : 'none'};
  --pt-danger: ${dark ? '#ff8287' : '#b42335'};
  --pt-warn: ${dark ? '#ffbc60' : '#984d00'};
}
${theme.rules}${font === 'geist' ? theme.geist : ''}
}
`
}

export function styleResponse(theme, path, method) {
  if (!['GET', 'HEAD'].includes(method)) return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}})
  const match = /^\/styles\/((?:[0-9a-f]{6}-){3}[0-9a-f]{6})\/(\d{1,2})\/([a-z]+)\/([a-z0-9][a-z0-9.-]{0,252}(?::\d{1,5})?)\/proxmox-tweaks\.user\.css$/.exec(path)
  if (!match) return new Response(null, {status: 404})
  const [, palette, radius, font, target] = match
  const port = target.split(':')[1]
  if (+radius > 12 || !Object.hasOwn(fonts, font) || (port && (+port < 1 || +port > 65535)))
    return new Response(null, {status: 400})
  const colors = palette.split('-').map(c => '#' + c)
  return new Response(method === 'HEAD' ? null : usercss(theme, colors, +radius, font, target), {
    headers: {
      'Content-Type': 'text/css; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
