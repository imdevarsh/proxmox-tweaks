import { latestTheme } from './release.js'
import { createServer } from 'node:http'
import { parseArgs } from 'node:util'
import { files, loadTheme, read } from './assets.js'
import { styleResponse } from './style.js'

const {
  values: { host, port },
} = parseArgs({
  options: {
    host: { type: 'string', default: '127.0.0.1' },
    port: { type: 'string', default: '8080' },
  },
})
const theme = latestTheme(loadTheme())
const assets = new Map([...files.keys()].map(name => [name, read('public/' + name)]))
createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  const file = path === '/' ? 'index.html' : path.slice(1)
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-cache')
  if (assets.has(file) && ['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(200, { 'Content-Type': files.get(file) })
    return res.end(assets.get(file))
  }
  const response = await styleResponse(theme, path, req.method)
  res.writeHead(response.status, Object.fromEntries(response.headers))
  res.end(Buffer.from(await response.arrayBuffer()))
}).listen(Number(port), host, () => console.log(`Theme studio at http://${host}:${port}`))
