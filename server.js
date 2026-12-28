import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { mkdirSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { dataPath, readLibrary, persist, editLibrary, fail, collection } from './src/library.js'
import { render } from './src/render.js'
import { auth } from './src/auth.js'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
}
async function jsonBody(req) {
  if (req.headers['content-type'] !== 'application/json') fail('JSON required.', 415)
  const chunks = []
  let length = 0
  for await (const part of req) {
    length += part.length
    if (length > 5000000) fail('Image too large. Use a file under 3 MB.', 413)
    chunks.push(part)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString()) || {}
  } catch {
    fail('Invalid request.')
  }
}
export function app(dir, origin) {
  const owner = auth(dir, origin)
  let state = readLibrary(dir)
  let site = render(state)
  return createServer(async (req, res) => {
    const json = (data, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(data))
    }
    const send = (file, body, status = 200) => {
      res.writeHead(status, { 'Content-Type': types[extname(file)] || types['.html'] })
      res.end(body)
    }
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; frame-src 'self'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'",
    )
    try {
      const path = new URL(req.url, origin).pathname.replace(/\/$/, '') || '/'
      const get = ['GET', 'HEAD'].includes(req.method)
      if (path.startsWith('/admin')) res.setHeader('X-Robots-Tag', 'noindex, nofollow')
      if (path.startsWith('/admin/api/')) {
        if (req.headers.host !== new URL(origin).host || (!get && req.headers.origin !== origin))
          fail('Open the dashboard at ' + origin + '/admin.', 403)
        if (path === '/admin/api/session' && get)
          return json({ signedIn: owner.signedIn(req), setup: !owner.ready() })
        if (path === '/admin/api/login' && req.method === 'POST') {
          await owner.login(req, res, await jsonBody(req))
          return json({ ok: true })
        }
        if (!owner.signedIn(req)) fail('Sign in to continue.', 401)
        if (path === '/admin/api/logout' && req.method === 'POST') {
          owner.logout(req, res)
          return json({ ok: true })
        }
        if (path !== '/admin/api/library') fail('Unknown request.', 404)
        if (get) return json(state)
        if (req.method !== 'POST') fail('Method not allowed.', 405)
        const cmd = await jsonBody(req)
        if (!owner.signedIn(req)) fail('Sign in to continue.', 401)
        const { next, item, image } = editLibrary(state, cmd)
        const rendered = render(next)
        if (cmd.action === 'preview') {
          if (item.kind === 'profile') {
            const page = (path) => {
              const html = rendered.output.get(path)
              return image ? html.replaceAll('/media/' + image.name, cmd.image) : html
            }
            return json({ html: page('/about'), home: page('/') })
          }
          const film = item.kind === 'film'
          const pagePath =
            item.kind === 'article'
              ? '/insights/' + item.id
              : '/portfolio/' + (film ? collection : item.id)
          let html = rendered.output.get(pagePath)
          if (image) html = html.replaceAll('/media/' + image.name, cmd.image)
          const filmIndex = film
            ? next.items.filter((i) => i.kind === 'film' && i.published).indexOf(item)
            : -1
          return json({ html, filmIndex })
        }
        if (image) {
          mkdirSync(join(dir, 'media'), { recursive: true, mode: 0o700 })
          writeFileSync(join(dir, 'media', image.name), image.bytes, { mode: 0o600 })
        }
        persist(dir, next)
        state = next
        site = rendered
        return json(state)
      }
      if (!get) fail('Method not allowed.', 405)
      if (['/admin', '/admin/app.js', '/admin/style.css'].includes(path)) {
        const file = path === '/admin' ? 'admin/index.html' : path.slice(1)
        return send(file, await readFile(file))
      }
      if (site.output.has(path)) return send(path, site.output.get(path), path === '/404' ? 404 : 200)
      if (/^\/media\/[a-f0-9]{64}\.(jpeg|webp|png)$/.test(path)) {
        const name = path.slice(7)
        if (
          site.media.has(name) ||
          (owner.signedIn(req) &&
            (state.profile.draft?.image === name || state.items.some((i) => i.draft?.image === name)))
        )
          return send(path, await readFile(join(dir, path)))
      }
      if (/^\/(fonts\/)?[\w.-]+\.(css|js|webp|svg|txt|woff2)$/.test(path))
        return send(path, await readFile('public' + path))
      send('404.html', site.output.get('/404'), 404)
    } catch (error) {
      if (error.code === 'ENOENT') return send('404.html', site.output.get('/404'), 404)
      if (!error.status) console.error(error)
      json(
        { error: error.status ? error.message : 'Unable to complete that request.' },
        error.status || 500,
      )
    }
  })
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 4173)
  const origin = process.env.SITE_ORIGIN || 'http://127.0.0.1:' + port
  if (new URL(origin).origin !== origin)
    throw Error('SITE_ORIGIN must be a plain origin without a trailing slash.')
  if (origin !== 'http://127.0.0.1:' + port && !origin.startsWith('https://'))
    throw Error('Use HTTPS for a hosted dashboard.')
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length < 12)
    throw Error('Set a longer ADMIN_PASSWORD.')
  app(dataPath, origin).listen(port, '127.0.0.1', () => console.log(origin + '/admin'))
}
