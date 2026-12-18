const url = 'https://github.com/imdevarsh/proxmox-tweaks/releases/latest/download/theme.json'

function validateTheme(theme) {
  const { version, rules, geist, presets, variants } = theme
  if (
    typeof version !== 'string' ||
    !/^\d+\.\d+\.\d+$/.test(version) ||
    typeof rules !== 'string' ||
    !rules.trim() ||
    typeof geist !== 'string' ||
    !geist.includes('@font-face') ||
    !presets?.Aurora ||
    !variants?.Aurora ||
    !Object.keys(presets).every(
      name => Array.isArray(presets[name]) && Array.isArray(variants[name]),
    )
  )
    throw Error('Invalid release theme')
  return theme
}

export function latestTheme(bundled, download = fetch) {
  let cached = bundled
  let expires = 0
  return async () => {
    if (Date.now() < expires) return cached
    try {
      const response = await download(url, { signal: AbortSignal.timeout(5000) })
      if (!response.ok) throw Error('Release download returned ' + response.status)
      cached = validateTheme(await response.json())
      expires = Date.now() + 300000
    } catch (error) {
      console.warn('Using cached or bundled theme:', error.message)
      expires = Date.now() + 60000
    }
    return cached
  }
}
