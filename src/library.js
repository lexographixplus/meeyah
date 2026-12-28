import { randomUUID, createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { work, defaultProfile } from './content.js'

export const collection = 'community-development-documentaries'
export const dataPath = process.env.DATA_DIR || '.data'
export const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
export function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status })
}
export function checkDrive(value) {
  let drive
  try {
    drive = new URL(value)
  } catch {
    fail('Enter a Google Drive file link.')
  }
  const file = /^\/file\/(?:u\/\d+\/)?d\/[\w-]+(?:\/(?:view|preview|edit))?\/?$/.test(drive.pathname)
  const shared = drive.pathname === '/open' && /^[\w-]+$/.test(drive.searchParams.get('id') || '')
  if (
    drive.origin !== 'https://drive.google.com' ||
    drive.username ||
    drive.password ||
    !(file || shared)
  ) {
    fail('Use the Google Drive file link for one video, not a folder.')
  }
  return drive.href
}
export function initialLibrary() {
  const items = work.map(({ films, slug, ...values }, i) => {
    const entry = { ...values, title: values.title.replace(/<\/?em>/g, ''), featured: i < 3 }
    return { id: slug, kind: 'project', published: entry }
  })
  for (const [i, f] of work.find((p) => p.slug === collection).films.entries()) {
    items.push({ id: 'film-' + i, kind: 'film', published: { name: f.title, url: f.url } })
  }
  return { revision: 0, items, profile: initialProfile() }
}
function initialProfile() {
  return { kind: 'profile', published: defaultProfile() }
}
export function readLibrary(dir = dataPath) {
  const file = join(dir, 'library.json')
  if (!existsSync(file)) return initialLibrary()
  const state = JSON.parse(readFileSync(file, 'utf8'))
  state.profile ??= initialProfile()
  return state
}
export function persist(dir, state) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const file = join(dir, 'library.json')
  writeFileSync(file + '.tmp', JSON.stringify(state, null, 2), { mode: 0o600 })
  renameSync(file + '.tmp', file)
}

const projectLimits = {
  name: 140,
  title: 220,
  line: 180,
  category: 100,
  org: 150,
  role: 140,
  period: 60,
  description: 900,
  detail: 8000,
  url: 2048,
  alt: 240,
}
const articleLimits = {
  name: 200,
  type: 20,
  author: 160,
  date: 10,
  excerpt: 360,
  body: 100000,
  url: 2048,
  alt: 240,
}
function validateProfile(values, publish) {
  function text(value, limit, label) {
    if (typeof value !== 'string' || value.length > limit)
      fail('Check ' + label + '. Maximum ' + limit + ' characters.')
    return value.trim().replace(/\r\n?/g, '\n')
  }
  const introduction = text(values?.introduction, 280, 'the homepage introduction')
  const bio = text(values.bio, 3000, 'the biography')
  if (publish && (!introduction || !bio))
    fail('Add a homepage introduction and biography before publishing.')
  if (!Array.isArray(values.experience) || values.experience.length > 50) fail('Include up to 50 roles.')
  const experience = values.experience.map((job, i) => {
    const org = text(job?.org, 150, 'the organisation')
    const role = text(job.role, 150, 'the job title')
    const period = text(job.period ?? '', 80, 'the dates')
    if (publish && (!org || !role))
      fail('Enter an organisation and job title for role ' + (i + 1) + ' or remove it.')
    return { org, role, period }
  })
  return {
    introduction,
    bio,
    more: text(values.more ?? '', 6000, 'the extended biography'),
    alt: text(values.alt ?? '', 240, 'the photo description'),
    experience,
  }
}
export function validate(values, kind, publish) {
  if (kind === 'profile') return validateProfile(values, publish)

  const limits = kind === 'article' ? articleLimits : projectLimits
  const fields =
    kind === 'film' ? ['name', 'description', 'period', 'role', 'url', 'alt'] : Object.keys(limits)
  const entry = {}
  for (const key of fields) {
    const value = values?.[key] ?? ''
    if (typeof value !== 'string' || value.length > limits[key])
      fail('Check the ' + key + ' field. Maximum ' + limits[key] + ' characters.')
    entry[key] = value.trim()
  }
  if (!entry.name) fail('Enter a title before saving.')
  if (kind === 'film') {
    if (publish || entry.url) entry.url = checkDrive(entry.url)
  } else {
    if (kind === 'article') {
      entry.type ||= 'Insight'
      entry.author ||= 'Mariama Sanyang'
      if (!['Insight', 'Publication'].includes(entry.type)) fail('Select Insight or Publication.')
      if (entry.date) {
        const date = new Date(entry.date)
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) ||
          !Number.isFinite(date.getTime()) ||
          date.toISOString().slice(0, 10) !== entry.date
        )
          fail('Enter a valid publication date.')
        if (entry.date > new Date().toISOString().slice(0, 10))
          fail('Use today or an earlier date. To publish later, leave the date blank and save a draft.')
      }
      if (publish && !entry.body && !(entry.type === 'Publication' && entry.url && entry.excerpt))
        fail(
          'Write the article before publishing. For an external publication, add a summary and a source link.',
        )
    } else {
      if (publish && (!entry.category || !entry.description || !entry.line))
        fail('Add a category, short summary and project description before publishing.')
      entry.featured = values.featured === true
    }
    if (entry.url) {
      let external
      try {
        external = new URL(entry.url)
      } catch {
        fail('Enter a full HTTPS link.')
      }
      if (external.protocol !== 'https:' || external.username || external.password)
        fail('Enter a full HTTPS link.')
      entry.url = external.href
    }
  }
  return entry
}
export function imageFile(value) {
  const match = /^data:image\/(jpeg|webp|png);base64,([a-zA-Z0-9+/=]+)$/.exec(value)
  if (!match) fail('Choose a JPG, PNG or WebP image.')
  const [, type, base64] = match
  const bytes = Buffer.from(base64, 'base64')
  const magic = { jpeg: 'ffd8ff', png: '89504e470d0a1a0a', webp: '52494646' }
  if (
    bytes.length > 3 * 1024 * 1024 ||
    !bytes.subarray(0, 8).toString('hex').startsWith(magic[type]) ||
    (type === 'webp' && bytes.toString('ascii', 8, 12) !== 'WEBP')
  )
    fail('Choose a valid JPG, PNG or WebP up to 3 MB.')
  return { name: createHash('sha256').update(bytes).digest('hex') + '.' + type, bytes }
}
export function editLibrary(state, cmd) {
  if (cmd.revision !== state.revision)
    fail('The library changed in another tab. Reload before editing again.', 409)
  const { action, kind } = cmd
  const profile = kind === 'profile'
  if (profile && (cmd.id != null || !['preview', 'publish', 'draft', 'discard'].includes(action)))
    fail('This profile action is not available.')
  if (!profile && !['project', 'film', 'article'].includes(kind)) fail('Unknown item type.')
  const next = structuredClone(state)
  next.revision++
  const items = next.items
  let item = profile
    ? (next.profile ??= initialProfile())
    : items.find((v) => v.id === cmd.id && v.kind === kind)
  if (cmd.id && !item) fail('Item not found.', 404)
  let image
  if (['draft', 'publish', 'preview'].includes(action)) {
    const entry = validate(cmd.values, kind, action === 'publish')
    if (!item) {
      const base =
        entry.name
          .toLowerCase()
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 72)
          .replace(/^-|-$/g, '') || kind
      let id = base
      while (items.some((i) => i.id === id)) id = base + '-' + randomUUID().slice(0, 8)
      item = { id, kind }
      if (kind === 'article') items.unshift(item)
      else items.push(item)
    }
    if (kind === 'article' && action !== 'draft')
      entry.date ||= item.published?.date || new Date().toISOString().slice(0, 10)
    entry.image = (item.draft || item.published)?.image || ''
    if (cmd.image === null) entry.image = ''
    else if (cmd.image !== undefined) {
      image = imageFile(cmd.image)
      entry.image = image.name
    }
    if (action === 'draft') item.draft = entry
    else {
      item.published = entry
      delete item.draft
    }
  } else {
    if (!item) fail('Select an item first.')
    if (action === 'discard' && item.published && item.draft) delete item.draft
    else if (action === 'unpublish' && item.published && item.id !== collection) {
      item.draft ||= item.published
      delete item.published
    } else if (action === 'delete' && !item.published) items.splice(items.indexOf(item), 1)
    else if (action === 'up' || action === 'down') {
      const group = items.filter((v) => v.kind === kind)
      const neighbour = group[group.indexOf(item) + (action === 'up' ? -1 : 1)]
      if (!neighbour) fail('Already at the end of the list.')
      const a = items.indexOf(item),
        b = items.indexOf(neighbour)
      items[a] = neighbour
      items[b] = item
    } else fail('This change is not available.')
  }
  return { next, image, item }
}
export function publishedWork(state) {
  const visible = state.items.filter((x) => x.published)
  const films = visible
    .filter((x) => x.kind === 'film')
    .map(({ published: p }) => ({ ...p, title: p.name }))
  return visible
    .filter((x) => x.kind === 'project')
    .map(({ id, published: p }) => {
      const project = Object.fromEntries(
        Object.entries(p).map(([k, v]) => [k, typeof v === 'string' ? escape(v) : v]),
      )
      const original = work.find((w) => w.slug === id)
      if (original && p.title === original.title.replace(/<\/?em>/g, '')) project.title = original.title
      else project.title ||= project.name
      project.slug = id
      if (id === collection) project.films = films
      return project
    })
}
