import { latestTheme } from './release.js'
import bundled from '../.generated/theme.json'
import { styleResponse } from './style.js'

const theme = latestTheme(bundled)

// Workers Static Assets serves matching files before invoking this handler.
export default {
  fetch(request) {
    return styleResponse(theme, new URL(request.url).pathname, request.method)
  },
}
