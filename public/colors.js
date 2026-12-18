export const rgb = color =>
  color
    .slice(1)
    .match(/../g)
    .map(n => parseInt(n, 16))
export function luminance(color) {
  const [r, g, b] = rgb(color).map(n => {
    const x = n / 255
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export const scheme = colors => (luminance(colors[1]) < 0.35 ? 'dark' : 'light')
export const onAccent = accent => (luminance(accent) > 0.18 ? '#080808' : '#fff')

export function contrastRatio(first, second) {
  const a = luminance(first) + 0.05
  const b = luminance(second) + 0.05
  return Math.max(a, b) / Math.min(a, b)
}

// Optional palette slots follow the four base colours in saved themes and style URLs.
export function resolveColors(colors, dark) {
  const [bg, panel, accent, text, cpu, memory, disk, border] = colors
  const line = mix(text, panel, 0.14)
  return [
    bg,
    panel,
    accent,
    text,
    cpu ?? accent,
    memory ?? (dark ? '#ad91ff' : '#8056d5'),
    disk ?? (dark ? '#42d49b' : '#13815c'),
    border ?? line,
    colors[8] ?? panel,
    colors[9] ?? mix(accent, panel, 0.17),
    colors[10] ?? (dark ? '#42d49b' : '#13815c'),
    colors[11] ?? mix(text, panel, 0.65),
    colors[12] ?? (dark ? '#ffbc60' : '#984d00'),
    colors[13] ?? (dark ? '#ff8287' : '#b42335'),
    colors[14] ?? mix(text, panel, 0.7),
    colors[15] ?? border ?? line,
  ]
}

export const defaultLayout = '111000'
export const validLayout = value => typeof value === 'string' && /^[012]{4}[01]{2}$/.test(value)

export function mix(first, second, weight) {
  const b = rgb(second)
  return (
    '#' +
    rgb(first)
      .map((n, i) =>
        Math.round(weight * n + (1 - weight) * b[i])
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
