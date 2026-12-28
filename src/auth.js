import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { join } from 'node:path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fail } from './library.js'
const derive = promisify(scrypt)
const token = () => randomBytes(32).toString('hex')
const lifetime = 8 * 60 * 60
export function auth(dir, origin) {
  const file = join(dir, 'owner.json')
  const secure = origin.startsWith('https:')
  const local = ['127.0.0.1', 'localhost'].includes(new URL(origin).hostname)
  const name = secure ? '__Host-mariama' : 'mariama'
  const sessions = new Map()
  const attempts = []
  const ready = () => existsSync(file) || !!process.env.ADMIN_PASSWORD
  const session = (req) =>
    req.headers.cookie
      ?.split('; ')
      .find((c) => c.startsWith(name + '='))
      ?.slice(name.length + 1)
  const signedIn = (req) => (sessions.get(session(req)) || 0) > Date.now()
  const cookie = (res, id, age) =>
    res.setHeader(
      'Set-Cookie',
      name +
        '=' +
        id +
        '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
        age +
        (secure ? '; Secure' : ''),
    )
  async function login(req, res, { password, setup }) {
    const now = Date.now()
    while (attempts.length && attempts[0] < now - 60000) attempts.shift()
    if (attempts.length >= 8) fail('Too many attempts. Try again in a minute.', 429)
    attempts.push(now)
    if (typeof password !== 'string' || password.length < 12 || password.length > 256)
      fail('Use a password between 12 and 256 characters.')
    const creating = !ready()
    if (creating && (!setup || !local || req.headers.forwarded || req.headers['x-forwarded-for']))
      fail('Initial setup is only available on the local server.', 403)
    if (!creating && setup) fail('The account is already set up. Reload to sign in.', 409)
    const stored =
      !creating && !process.env.ADMIN_PASSWORD ? JSON.parse(readFileSync(file, 'utf8')) : null
    const salt = stored?.salt || token()
    const hash = async (text) =>
      derive(text, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
    const result = await hash(password)
    if (creating) {
      mkdirSync(dir, { recursive: true, mode: 0o700 })
      writeFileSync(file, JSON.stringify({ salt, hash: result.toString('hex') }), {
        mode: 0o600,
        flag: 'wx',
      })
    } else {
      const expected = stored ? Buffer.from(stored.hash, 'hex') : await hash(process.env.ADMIN_PASSWORD)
      if (!timingSafeEqual(result, expected)) fail('Incorrect password. Try again.', 401)
    }
    attempts.length = 0
    for (const [id, expiry] of sessions) if (expiry <= now) sessions.delete(id)
    const id = token()
    sessions.set(id, now + lifetime * 1000)
    cookie(res, id, lifetime)
  }
  function logout(req, res) {
    sessions.delete(session(req))
    cookie(res, '', 0)
  }
  return { ready, signedIn, login, logout }
}
