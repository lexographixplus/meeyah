import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { publishedArticles } from './src/articles.js'
import { createPages } from './src/pages.js'
import { services } from './src/content.js'
import { filmList, workUrl } from './src/components.js'

import { readLibrary, publishedWork } from './src/library.js'
const state = readLibrary()
const work = publishedWork(state)
const pages = createPages(work, publishedArticles(state))
const html = (path) => readFileSync('dist' + path + '/index.html', 'utf8')
const paths = new Set(pages.map(([path]) => path))
test('Documentaries are hidden until supplied and preserve Drive links and resource keys', () => {
  assert.equal(filmList([]), '')
  const markup = filmList([
    {
      title: 'Water & <land>',
      url: 'https://drive.google.com/file/d/test_A/view?usp=sharing&resourcekey=test',
    },
    { title: 'Second film', url: 'https://drive.google.com/open?id=test_B' },
  ])
  assert.equal(markup.match(/Watch on Google Drive/g).length, 2)
  assert.match(markup, /Water &amp; &lt;land>/)
  assert.match(markup, /usp=sharing&amp;resourcekey=test/)
  assert.match(markup, /open\?id=test_B/)
  for (const url of [
    'javascript:void(0)',
    'https://drive.google.com/drive/folders/test',
    'https://example.com/file/d/test/view',
  ]) {
    assert.throws(() => filmList([{ title: 'Invalid', url }]), /Google Drive file link/)
  }
})
test('Every page has one heading, a distinct route and working internal links', () => {
  assert.equal(paths.size, pages.length)
  for (const path of paths) {
    const source = html(path)
    assert.equal(source.match(/<h1>/g)?.length, 1, path)
    for (const [, href] of source.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = new URL(href, 'https://local' + path)
      if (url.origin !== 'https://local') continue
      assert(paths.has(url.pathname) || existsSync('dist' + url.pathname), path + ' → ' + href)
      if (url.hash) assert(html(url.pathname).includes('id="' + url.hash.slice(1) + '"'), href)
    }
  }
})
test('All projects and service enquiries are reachable', () => {
  for (const project of work) {
    assert(html('/portfolio').includes(workUrl(project)))
    if (project.role) assert(html(workUrl(project)).includes(project.role))
  }
  services.forEach((_, i) => {
    assert(html('/expertise').includes('id="service-' + (i + 1) + '"'))
    assert(html('/expertise').includes('/contact?service=' + (i + 1)))
  })
})
test('Fonts and CSS images are in the static build', () => {
  const css = readFileSync('dist/site.css', 'utf8')
  for (const [, path] of css.matchAll(/url\(([^)]+)\)/g)) assert(existsSync('dist' + path), path)
})

import { initialLibrary, editLibrary, collection, persist, imageFile } from './src/library.js'
import { render } from './src/render.js'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('The film workflow isolates drafts and only publishes complete Drive entries', () => {
  const start = initialLibrary()
  const film = {
    kind: 'film',
    values: { name: 'Private film', description: 'On location', role: 'Producer', period: '2025' },
  }
  const { next, item } = editLibrary(start, { ...film, revision: 0, action: 'draft' })
  const path = '/portfolio/' + collection
  assert.doesNotMatch(render(next).output.get(path), /Private film/)
  assert.throws(
    () => editLibrary(next, { ...film, id: item.id, revision: 1, action: 'publish' }),
    /Drive/,
  )
  film.values.url = 'https://drive.google.com/file/d/temp_A/view'
  const { next: published } = editLibrary(next, { ...film, id: item.id, revision: 1, action: 'publish' })
  assert.match(render(published).output.get(path), /Private film/)
  assert.match(render(published).output.get('/'), /#films/)
  const { next: unpublished } = editLibrary(published, {
    kind: 'film',
    action: 'unpublish',
    id: item.id,
    revision: 2,
  })
  assert.doesNotMatch(render(unpublished).output.get(path), /Private film/)
  assert.throws(() =>
    editLibrary(next, { kind: 'project', id: collection, revision: 1, action: 'unpublish' }),
  )
})

test('Project edits survive restarts and retain their URL. Unpublishing removes public references.', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'meeyah-library-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const values = {
    name: 'A sample',
    description: 'Sample description',
    category: 'Education',
    line: 'Short summary',
    featured: true,
  }
  const cover = 'data:image/webp;base64,' + readFileSync('public/river.webp').toString('base64')
  const { next, item, image } = editLibrary(initialLibrary(), {
    action: 'publish',
    kind: 'project',
    values,
    image: cover,
    revision: 0,
  })
  persist(dir, next)
  const loaded = readLibrary(dir)
  assert.deepEqual(loaded, next)
  const url = '/portfolio/' + item.id
  assert(render(loaded).media.has(image.name))
  for (const path of ['/', '/portfolio', '/sitemap.xml'])
    assert(render(loaded).output.get(path).includes(url))
  const edit = { kind: 'project', id: item.id, values: { ...values, name: 'New <title> & text' } }
  const { next: draft } = editLibrary(loaded, { ...edit, revision: 1, action: 'draft' })
  assert.doesNotMatch(render(draft).output.get(url), /New &lt;/)
  assert.throws(() => editLibrary(draft, { ...edit, revision: 1, action: 'publish' }), /another tab/)
  const { next: updated } = editLibrary(draft, { ...edit, revision: 2, action: 'publish' })
  assert.match(render(updated).output.get(url), /New &lt;title> &amp; text/)
  const { next: hidden } = editLibrary(updated, { ...edit, revision: 3, action: 'unpublish' })
  const result = render(hidden)
  assert(!result.output.has(url))
  assert(!result.media.has(image.name))
  for (const html of result.output.values()) assert(!html.includes(url))
  assert.throws(() => imageFile('data:image/png;base64,ZmFrZQ=='))
  assert.throws(() =>
    editLibrary(loaded, {
      ...edit,
      action: 'draft',
      revision: 1,
      values: { ...values, url: 'javascript:void(0)' },
    }),
  )
})

test('Changing project order never breaks the existing documentary feature', () => {
  let state = initialLibrary()
  for (const entry of state.items.filter((i) => i.id !== collection)) {
    state = editLibrary(state, {
      id: entry.id,
      kind: 'project',
      revision: state.revision,
      action: 'unpublish',
    }).next
  }
  const home = render(state).output.get('/')
  assert(home.includes('/portfolio/' + collection))
  assert(!home.includes('id="work"'))
  assert(
    !render(state)
      .output.get('/portfolio/' + collection)
      .includes('Next project'),
  )
})

import { auth } from './src/auth.js'
test('The local owner can set a password once, log out and sign back in after restart', async (t) => {
  if (process.env.ADMIN_PASSWORD) return t.skip('Local setup is disabled by the environment.')
  const dir = mkdtempSync(join(tmpdir(), 'meeyah-auth-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const req = { headers: {} }
  const res = {
    setHeader(name, value) {
      if (name === 'Set-Cookie') req.headers.cookie = value.split(';')[0]
    },
  }
  const origin = 'http://127.0.0.1:4173'
  const first = auth(dir, origin)
  const password = 'temporary-test-only'
  assert(!first.ready())
  await assert.rejects(
    auth(dir, 'https://test.example').login(req, res, { password, setup: true }),
    /local server/,
  )
  await first.login(req, res, { password, setup: true })
  assert(first.signedIn(req))
  await assert.rejects(first.login(req, res, { password, setup: true }), /already/)
  first.logout(req, res)
  assert(!first.signedIn(req))
  const second = auth(dir, origin)
  assert(second.ready())
  await assert.rejects(second.login(req, res, { password: 'wrong-password' }), /Incorrect/)
  await second.login(req, res, { password })
  assert(second.signedIn(req))
})

test('Articles preview privately, keep their URL after edits and leave no public references when unpublished', () => {
  let library = initialLibrary()
  const create = { kind: 'article', values: { name: 'A new story' } }
  const { next: draft, item } = editLibrary(library, { ...create, action: 'draft', revision: 0 })
  assert(!render(draft).output.get('/insights').includes('A new story'))
  const path = '/insights/a-new-story'
  assert(!render(draft).output.has(path))
  const write = {
    kind: 'article',
    id: item.id,
    values: {
      name: 'The change',
      body: 'Paragraph one.\n## A new section\n> Our story.\n- Try **this**\n- _Then_ [read](https://example.com/paper)',
    },
  }
  const preview = editLibrary(draft, { ...write, action: 'preview', revision: 1 })
  const html = render(preview.next).output.get(path)
  for (const fragment of [
    '<h2>A new section</h2>',
    '<blockquote>Our story.</blockquote>',
    '<strong>this</strong>',
    '<em>Then</em>',
    'href="https://example.com/paper"',
    'By Mariama Sanyang',
  ])
    assert(html.includes(fragment))
  assert(!render(draft).output.has(path))
  library = editLibrary(draft, { ...write, action: 'publish', revision: 1 }).next
  const links = render(library).output
  assert(links.get('/insights').includes(path))
  assert(links.get('/sitemap.xml').includes(path))
  const change = { ...write, values: { name: 'Revised', body: 'Private updates' } }
  library = editLibrary(library, { ...change, action: 'draft', revision: 2 }).next
  assert.equal(render(library).output.get(path), links.get(path))
  library = editLibrary(library, { ...change, action: 'publish', revision: 3 }).next
  assert(render(library).output.get(path).includes('Private updates'))
  library = editLibrary(library, { ...change, action: 'unpublish', revision: 4 }).next
  const hidden = render(library).output
  assert(!hidden.has(path))
  for (const content of hidden.values()) assert(!content.includes(path))
})
test('Linked publications support covers, escaped text, custom bylines and explicit dates', () => {
  const values = {
    type: 'Publication',
    name: 'Test & <story>',
    author: 'Two Authors',
    date: '2021-05-30',
    excerpt: 'A summary.',
    url: 'https://example.com/report?x=1&y=2',
    alt: 'Cover "illustration"',
  }
  const cmd = {
    kind: 'article',
    action: 'publish',
    revision: 0,
    values,
    image: 'data:image/webp;base64,' + readFileSync('public/river.webp').toString('base64'),
  }
  const { next, image, item } = editLibrary(initialLibrary(), cmd)
  const { output, media } = render(next)
  const article = output.get('/insights/' + item.id)
  assert(media.has(image.name))
  for (const fragment of [
    'By Two Authors',
    '30 May 2021',
    'Test &amp; &lt;story>',
    '/media/' + image.name,
    'report?x=1&amp;y=2',
    'Read the original publication',
  ])
    assert(article.includes(fragment))
  assert(!article.includes('min read'))
  const updated = editLibrary(next, {
    ...cmd,
    revision: 1,
    values: { ...values, body: 'Independent article', name: 'Another story' },
  })
  const homepage = render(updated.next).output.get('/insights')
  assert(homepage.indexOf('Another story') < homepage.indexOf('Test &amp;'))
})
test('Writing validation rejects empty posts, invalid dates and unsafe links', () => {
  const cmd = { action: 'publish', kind: 'article', revision: 0 }
  const save = (values) => editLibrary(initialLibrary(), { ...cmd, values: { name: 'Test', ...values } })
  for (const values of [
    {},
    { type: 'Publication', url: 'https://example.com' },
    { date: '2025-02-30', body: 'Test' },
    { body: 'Test', url: 'javascript:void(0)' },
    { body: 'Test', type: 'Unknown' },
  ])
    assert.throws(() => save(values))
  const { next } = save({ body: '<script>invalid</script>\n[unsafe](javascript:example)' })
  const page = render(next).output.get('/insights/test')
  assert(page.includes('&lt;script>invalid'))
  assert(!page.includes('href="javascript:'))
})

test('Existing libraries inherit the profile, keep draft images private and publish both pages together', () => {
  const dir = mkdtempSync(join(tmpdir(), 'studio-profile-'))
  try {
    const legacy = initialLibrary()
    delete legacy.profile
    persist(dir, legacy)
    const initial = readLibrary(dir)
    assert.equal(initial.profile.published.experience.length, 5)
    assert.deepEqual(initial.items, legacy.items)
    const before = render(initial)
    assert.match(before.output.get('/'), /src="\/portrait.webp"/)
    assert.match(before.output.get('/about'), /src="\/mariama.webp"/)
    const values = {
      introduction: 'My "new" introduction & more',
      bio: 'A short <script>biography</script>\n\nAnother paragraph',
      more: 'Only on About',
      alt: 'My "portrait"',
      experience: [
        { org: 'New & Current', role: 'Director', period: '2024 – present' },
        { org: 'Earlier', role: 'Producer' },
      ],
    }
    const cmd = {
      kind: 'profile',
      revision: 0,
      values,
      image: 'data:image/webp;base64,' + readFileSync('public/mariama.webp').toString('base64'),
    }
    const { next: draft, image } = editLibrary(initial, { ...cmd, action: 'draft' })
    persist(dir, draft)
    const restored = readLibrary(dir)
    assert.deepEqual(render(restored), before)
    assert.equal(restored.profile.draft.image, image.name)
    const preview = editLibrary(initial, { ...cmd, action: 'preview' }).next
    const publish = editLibrary(restored, {
      kind: 'profile',
      action: 'publish',
      revision: 1,
      values,
    }).next
    assert.deepEqual(render(preview), render(publish))
    assert.deepEqual(publish.items, initial.items)
    assert.equal(publish.profile.draft, undefined)
    assert.equal(render(publish).media.has(image.name), true)
    persist(dir, publish)
    const site = render(readLibrary(dir))
    const home = site.output.get('/'),
      about = site.output.get('/about')
    assert.match(home, /My &quot;new&quot; introduction &amp; more/)
    for (const page of [home, about]) {
      assert(page.includes('/media/' + image.name))
      assert.match(page, /alt="My &quot;portrait&quot;"/)
      assert.match(page, /A short &lt;script>biography&lt;\/script><\/p>\s*<p>Another paragraph/)
    }
    assert(!home.includes('Only on About'))
    assert(about.includes('Only on About'))
    assert(
      about.includes('New &amp; Current') &&
        about.indexOf('New &amp; Current') < about.indexOf('Earlier'),
    )
    assert.match(about, /Director<small>2024 – present/)
    const reverted = editLibrary(publish, {
      kind: 'profile',
      revision: 2,
      action: 'publish',
      values: { ...values, experience: [] },
      image: null,
    }).next
    assert.equal(render(reverted).media.size, 0)
    assert.match(render(reverted).output.get('/'), /src="\/portrait.webp"/)
    assert.doesNotMatch(render(reverted).output.get('/about'), /Professional <em>experience/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
test('Incomplete profiles can be drafted and discarded, but invalid updates cannot go live', () => {
  const original = initialLibrary()
  const values = { ...original.profile.published, experience: [{ org: 'Company', role: '' }] }
  const change = { kind: 'profile', values, revision: 0, action: 'publish' }
  assert.throws(() => editLibrary(original, change), /job title/)
  assert.throws(() => editLibrary(original, { ...change, values: { ...values, bio: ' ' } }), /biography/)
  assert.throws(
    () => editLibrary(original, { ...change, values: { ...values, experience: [null] } }),
    /organisation/,
  )
  assert.throws(
    () => editLibrary(original, { ...change, values: original.profile.published, image: 'bad' }),
    /image/,
  )
  for (const action of ['delete', 'unpublish', 'up', 'down'])
    assert.throws(() => editLibrary(original, { ...change, action }), /action/)
  const draft = editLibrary(original, { ...change, action: 'draft' }).next
  assert.throws(() => editLibrary(draft, change), /another tab/)
  const clean = editLibrary(draft, { kind: 'profile', action: 'discard', revision: 1 }).next
  assert.deepEqual(clean.profile, original.profile)
})
