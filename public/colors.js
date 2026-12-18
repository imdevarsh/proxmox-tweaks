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
