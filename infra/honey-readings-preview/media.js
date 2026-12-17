import crypto from 'crypto'
import fs from 'fs'

const lifetimeSeconds = 12 * 60 * 60
const audioSources = /src="(full-evening\.mp3|clips\/track-0[1-8]\.mp3)"/g

function page(request) {
  const expires = Math.floor(Date.now() / 1000) + lifetimeSeconds
  const key = request.variables.honey_media_key
  const html = fs.readFileSync('/usr/share/nginx/html/index.html', 'utf8')
  const signed = html.replace(audioSources, (_attribute, file) => {
    const signature = crypto.createHash('md5').update(`${expires}:${file}:${key}`).digest('base64url')
    return `src="/play/${expires}/${signature}/${file}"`
  })
  request.headersOut['Content-Type'] = 'text/html; charset=utf-8'
  request.return(200, signed)
}

export default { page }
