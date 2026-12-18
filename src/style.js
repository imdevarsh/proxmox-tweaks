import {
  defaultLayout,
  validLayout,
  onAccent,
  resolveColors,
  rgb,
  scheme,
} from '../public/colors.js'
import { targetRule, validTarget } from '../public/targets.js'

export { luminance } from '../public/colors.js'
const fonts = {
  geist: '"PT Geist", system-ui, sans-serif',
  system: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  inter: 'Inter, "Segoe UI", system-ui, sans-serif',
  mono: 'ui-monospace, "Cascadia Mono", "Liberation Mono", monospace',
}

function chartRotation(accent) {
  const [r, g, b] = rgb(accent)
  const max = Math.max(r, g, b)
  const delta = max - Math.min(r, g, b)
  if (delta <= 0.15 * max) return 140
  const hue = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta
  return Math.round(((hue + 6) % 6) * 60) - 69
}

function variables(colors, radius, font, dark) {
  const [
    bg,
    panel,
    accent,
    text,
    cpu,
    memory,
    disk,
    line,
    sidebar,
    selection,
    running,
    stopped,
    warn,
    danger,
    icons,
    scroll,
  ] = resolveColors(colors, dark)
  return `{
  color-scheme: ${dark ? 'dark' : 'light'} !important;
  --pt-line: ${line};
  --pt-chart-rotation: ${chartRotation(accent)}deg;
  --pt-field: ${dark ? 'var(--pt-bg)' : 'var(--pt-panel)'};
  --pt-shadow: ${dark ? 'rgb(0 0 0 / 30%)' : 'rgb(24 34 58 / 14%)'};
  --pt-cpu: ${cpu};
  --pt-memory: ${memory};
  --pt-disk: ${disk};
  --pt-bg: ${bg};
  --pt-panel: ${panel};
  --pt-accent: ${accent};
  --pt-text: ${text};
  --pt-on-accent: ${onAccent(accent)};
  --pt-radius: ${radius}px;
  --pt-font: ${fonts[font]};
  --pt-icon-filter: ${dark ? 'invert(.85) hue-rotate(180deg)' : 'none'};
  --pt-logo-filter: ${dark ? 'invert(1) hue-rotate(180deg)' : 'none'};
  --pt-danger: ${danger};
  --pt-warn: ${warn};
  --pt-sidebar: ${sidebar};
  --pt-running: ${running};
  --pt-stopped: ${stopped};
  --pt-icons: ${icons};
  --pt-scroll: ${scroll};
  --pt-selection: ${colors[9] ? selection : 'initial'};
  --pt-border: ${colors[7] ? line : 'initial'};
}
`
}

export function usercss(
  theme,
  colors,
  radius,
  font,
  target,
  mode = 'fixed',
  night,
  layout = defaultLayout,
) {
  function title(palette) {
    return (
      Object.keys(theme.presets).find(k =>
        [theme.presets[k], theme.variants[k]].some(p => p.join() === palette.join()),
      ) || 'Custom'
    )
  }
  const name = mode === 'auto' ? title(colors) + ' / ' + title(night) : title(colors)
  const root = ':root:has(body.x-body)'
  const dark = mode === 'fixed' ? scheme(colors) === 'dark' : mode === 'dark'
  let palette = root + ' ' + variables(colors, radius, font, dark)
  if (mode === 'auto') {
    // PVE omits the dark stylesheet in light mode and adds a media
    // condition to the same link in auto mode. Explicit dark wins over OS.
    const link = 'head link[rel="stylesheet"][href*="theme-proxmox-dark.css"]'
    const nightVars = variables(night, radius, font, true)
    palette += `${root}:has(${link}:not([media])) ${nightVars}@media (prefers-color-scheme: dark) {
${root}:has(${link}[media*="prefers-color-scheme"]) ${nightVars}}
`
  }
  return `/* ==UserStyle==
@name         Proxmox Tweaks
@namespace    github.com/imdevarsh/proxmox-tweaks
@version      ${theme.version}
@homepageURL  https://github.com/imdevarsh/proxmox-tweaks
@description  Proxmox VE • ${name} theme
==/UserStyle== */

@-moz-document ${targetRule(target)} {
${palette}${theme.rules}${layoutRules(layout)}${font === 'geist' ? theme.geist : ''}
}
`
}

export function styleResponse(theme, path, method) {
  if (!['GET', 'HEAD'].includes(method))
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
  const match =
    /^\/styles\/(?:(auto|light|dark)\/)?([a-f0-9-]{27,111})(?:\/([a-f0-9-]{27,111}))?\/(\d{1,2})\/([a-z]+)(?:-([0-9]{6}))?\/([a-z0-9.,:~-]+)\/proxmox-tweaks\.user\.css$/.exec(
      path,
    )
  if (!match) return new Response(null, { status: 404 })
  const [, mode, palette, night, radius, font, layout = defaultLayout, target] = match
  const valid = /^(?:[0-9a-f]{6}-){3}[0-9a-f]{6}(?:(?:-(?:[0-9a-f]{6}|a)){0,11}-[0-9a-f]{6})?$/
  if (!valid.test(palette) || (mode === 'auto' ? !night || !valid.test(night) : night))
    return new Response(null, { status: 400 })
  if (!validLayout(layout) || +radius > 12 || !Object.hasOwn(fonts, font) || !validTarget(target))
    return new Response(null, { status: 400 })
  // Resolve the release only after validation. HEAD needs no stylesheet.
  if (typeof theme === 'function' && method === 'GET') return theme().then(render)
  return render(theme)

  function render(theme) {
    const decode = value => value.split('-').map(c => (c === 'a' ? null : '#' + c))
    return new Response(
      method === 'HEAD'
        ? null
        : usercss(
            theme,
            decode(palette),
            +radius,
            font,
            target,
            mode,
            night && decode(night),
            layout,
          ),
      {
        headers: {
          'Content-Type': 'text/css; charset=utf-8',
          'Cache-Control': 'no-cache',
          'Referrer-Policy': 'no-referrer',
          'X-Content-Type-Options': 'nosniff',
        },
      },
    )
  }
}

// The six digits encode density, type size, shadows, buttons, stripes and branding.
function layoutRules(layout) {
  if (layout === defaultLayout) return ''
  const [density, size, shadow, buttons, stripes, hide] = [...layout].map(Number)
  return `
body.x-body {
  ${
    density === 1
      ? ''
      : `
  .x-grid .x-grid-cell-inner, .x-tree-panel[id^='pveResourceTree-'] .x-grid-cell-inner { padding-block: ${density ? 10 : 5}px !important; }
  .x-treelist-pve-nav .x-treelist-row { padding-block: ${density ? 6 : 2}px; }`
  }
  ${
    size === 1
      ? ''
      : `
  &, .x-grid-item, .x-grid-cell-inner, .x-tree-panel .x-tree-node-text, .x-treelist-pve-nav .x-treelist-item-text, .x-form-text, .x-form-item-label, .x-btn-inner, .x-menu-item-text { font-size: ${size ? 14 : 12}px !important; }`
  }
  ${
    shadow === 1
      ? ''
      : `
  --pt-shadow: ${shadow ? 'rgb(0 0 0 / 42%)' : 'transparent'};
  --pt-depth: ${shadow ? '0 5px 14px var(--pt-shadow)' : 'none'};
  .x-window, .x-menu { box-shadow: var(--pt-depth) !important; }`
  }
  ${
    buttons
      ? `.x-btn-default-small:not(:has(.fa-user, .fa-book, .fa-gear, .fa-cube, .fa-question-circle)) {
    background: ${buttons === 1 ? 'transparent' : 'var(--pt-soft)'} !important;
    color: var(--pt-text) !important;
  }`
      : ''
  }
  ${stripes ? '.x-grid:not(.x-tree-panel) .x-grid-item:nth-child(even):not(.x-grid-item-selected,.x-grid-item-over,.proxmox-invalid-row,.proxmox-warning-row) { background-color: var(--pt-raised) !important; }' : ''}
  ${hide ? ":is([id^='proxmoxLogoSvg-'], [id^='proxmoxlogo-']) { visibility: hidden !important; }" : ''}
}
`
}
