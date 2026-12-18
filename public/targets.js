// Keep existing HTTPS install URLs intact. A tilde cannot occur in a valid host.
export function splitTarget(entry) {
  return entry.startsWith('http~')
    ? { protocol: 'http', host: entry.slice(5) }
    : { protocol: 'https', host: entry }
}

export function parseAddress(input) {
  const match = /^(https?):\/\/([^/?#]+)(?:[/?#].*)?$/i.exec(input.trim())
  return match && { protocol: match[1].toLowerCase(), host: match[2] }
}

export function normalizeHost(input, protocol = 'https') {
  const pasted = parseAddress(input)
  if (pasted) protocol = pasted.protocol
  const value = (pasted ? pasted.host : input.trim()).toLowerCase().replace(/\/$/, '')
  const [host, port] = value.split(':')
  if (
    !/^[a-z0-9][a-z0-9.-]*(?::[0-9]{1,5})?$/.test(value) ||
    host.length > 253 ||
    host.includes('..') ||
    Number(port) === 0
  )
    return null
  try {
    const address = new URL(protocol + '://' + value)
    if (protocol === 'http') return 'http~' + address.host
    return address.host === 'standard' ? null : address.host
  } catch {
    return null
  }
}

export function validTarget(target) {
  const entries = target.split(',')
  return (
    entries.every((entry, index) => {
      if (entry === 'standard') return index === 0
      const { host, protocol } = splitTarget(entry)
      return normalizeHost(host, protocol) === entry
    }) && new Set(entries).size === entries.length
  )
}

export function targetRule(target) {
  return target
    .split(',')
    .map(entry => {
      if (entry === 'standard') return 'regexp("https://[^/]+:8006/.*")'
      const { protocol, host } = splitTarget(entry)
      return `url-prefix("${protocol}://${host}/")`
    })
    .join(', ')
}
