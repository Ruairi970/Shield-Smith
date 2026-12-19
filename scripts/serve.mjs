import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const port = +(process.env.PORT || 3000)
http
  .createServer((req, res) => {
    const file = req.url.split('?')[0]
    const ok = ['/', '/index.html'].includes(file)
    const allowed = [
      'ShieldSmith-Windows-x64.zip',
      'ShieldSmith-Source.zip',
      'ShieldSmith.html',
      'ShieldSmith-Guide.md',
      'ShieldSmith-Preview.png',
      'ShieldSmith-Verification.md',
    ]
    const download = process.env.SHIP_FOLDER && allowed.some((s) => file === '/' + s)
    if (!ok && !download) {
      res.writeHead(404)
      res.end()
      return
    }
    const target = ok ? 'dist/index.html' : path.join(process.env.SHIP_FOLDER, file.slice(1))
    if (!fs.existsSync(target)) {
      res.writeHead(404)
      res.end()
      return
    }
    const type = ok
      ? 'text/html; charset=utf-8'
      : file.endsWith('.png')
        ? 'image/png'
        : file.endsWith('.md')
          ? 'text/plain; charset=utf-8'
          : 'application/octet-stream'
    const stat = fs.statSync(target)
    const headers = {
      'content-type': type,
      'content-length': stat.size,
      'x-content-type-options': 'nosniff',
    }
    if (download && type === 'application/octet-stream')
      headers['content-disposition'] = 'attachment; filename="' + file.slice(1) + '"'
    res.writeHead(200, headers)
    if (req.method === 'HEAD') res.end()
    else fs.createReadStream(target).pipe(res)
  })
  .listen(port, '0.0.0.0', () => console.log('ShieldSmith on port ' + port))
