import { latestTheme } from './release.js'
import bundled from '../.generated/theme.json'
import { styleResponse } from './style.js'

const release = latestTheme(bundled)

// Workers Static Assets serves matching files before invoking this handler.
export default {
  fetch(request, env) {
    const theme = env.LOCAL_THEME === 'true' ? bundled : release
    return styleResponse(theme, new URL(request.url).pathname, request.method)
  },
}
