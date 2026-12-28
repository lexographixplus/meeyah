const $ = (selector) => document.querySelector(selector)
const sign = $('#sign'),
  edit = $('#edit'),
  preview = $('#preview')
const esc = (value) =>
  String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;')
const collection = 'community-development-documentaries'
const types = {
  profile: { name: 'profile', tab: 'My profile' },
  project: { name: 'project', tab: 'Projects' },
  film: { name: 'documentary', tab: 'Documentaries' },
  article: { name: 'article', tab: 'Insights & Publications' },
}
let library,
  active = 'project',
  current,
  dirty = false,
  cover,
  setup = false,
  busy = false,
  reading = false

async function request(endpoint, data) {
  const response = await fetch(
    '/admin/api/' + endpoint,
    data
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
      : {},
  )
  const result = await response.json()
  if (!response.ok) {
    if (response.status === 401 && endpoint === 'library')
      throw Error('Your session expired. Sign in again in another tab, then retry.')
    throw Error(result.error)
  }
  return result
}
const paths = {
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2z',
  trash: 'M3 6h18 M6 6l1 15h10l1-15 M9 6V3h6v3 M10 10v7 M14 10v7',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  draft:
    'M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7 M17 4l3 3 M9 15l1-4L18 3a2.12 2.12 0 0 1 3 3l-8 8z',
  project: 'M2 7V6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z M2 10h20',
  film: 'M3 5l17-3 1 5-17 3z M4 10h17v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z M7 5l4 4 M13 4l4 4',
  article:
    'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M7 7h4v4H7z M15 7h2 M15 11h2 M7 15h10 M7 18h6',
  logout: 'M10 4H4v16h6 M9 12h12m-5-5 5 5-5 5',
  menu: 'M3 5h18 M3 12h18 M3 19h18',
  close: 'M5 5l14 14 M19 5 5 19',
  external: 'M14 3h7v7 M21 3 10 14 M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
  plus: 'M5 12h14M12 5v14',
  down: 'M6 9l6 6 6-6',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  left: 'M21 12H3m7-7-7 7 7 7',
  up: 'M12 20V4m-7 7 7-7 7 7',
  lower: 'M12 4v16m-7-7 7 7 7-7',
  eye: 'M2 12q10-16 20 0-10 16-20 0Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  hidden: 'M3 3l18 18 M9 5q7-2 13 7l-3 4 M6 7l-4 5q6 10 14 6 M10 10q-2 6 4 4',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  filter:
    'M3 7h3m4 0h11 M3 17h11m4 0h3 M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M18 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  image: 'M3 4h18v16H3z M3 17l5-5 4 4 4-5 5 6 M12 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  upload: 'M12 15V3m-6 6 6-6 6 6 M3 15v5h18v-5',
  star: 'M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1z',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M8 12l3 3 5-6',
  calendar: 'M3 5h18v16H3z M7 3v4m10-4v4 M3 10h18',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  pen: 'M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1z M14 5l5 5',
}
const icon = (name) =>
  `<svg class="glyph ${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
const views = {
  overview: 'Overview',
  drafts: 'Drafts',
  ...Object.fromEntries(Object.entries(types).map(([k, v]) => [k, v.tab])),
}
let view = 'overview'
const query = $('#query'),
  filter = $('#status')
const matches = {
  published: (i) => !!i.published,
  draft: (i) => !!i.draft,
  edits: (i) => i.published && i.draft,
  featured: (i) => i.published?.featured,
}
function drawer(open) {
  document.body.classList.toggle('drawer', open)
  $('#menu').setAttribute('aria-expanded', open)
  $('#scrim').hidden = !open
  $('main').inert = $('#top').inert = open
  if (open) $('#close-nav').focus()
  else if ($('#sidebar').contains(document.activeElement)) $('#menu').focus()
}
$('#menu').onclick = () => drawer(true)
$('#scrim').onclick = $('#close-nav').onclick = () => drawer(false)
matchMedia('(max-width: 920px)').onchange = () => drawer(false)
function closeMenus(except) {
  for (const menu of document.querySelectorAll('details[open]')) if (menu !== except) menu.open = false
}
document.addEventListener('click', (e) => closeMenus(e.target.closest('details')))
document.addEventListener('focusin', (e) => closeMenus(e.target.closest('details')))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const menu = $('details[open]')
    if (menu) {
      menu.querySelector('summary').focus()
      closeMenus()
    } else if (!$('#scrim').hidden) drawer(false)
  }
})
function show(id) {
  closeMenus()
  drawer(false)
  for (const el of document.querySelectorAll('main > *')) el.hidden = el.id !== id
  $('#sidebar').hidden = $('#top').hidden = id === 'access'
  $('#create').hidden = id === 'editor'
  const editing = id === 'editor'
  $('#crumb').hidden = editing || view !== 'overview'
  $('#back').hidden = !$('#crumb').hidden
  $('#back').innerHTML = icon('left') + esc(editing ? views[view] : 'Overview')
  window.scrollTo(0, 0)
}
function resetFilters() {
  query.value = filter.value = ''
}
function inView(item) {
  return view === 'overview' || (view === 'drafts' ? matches.draft(item) : item.kind === view)
}
// The profile is a single permanent page, separate from the sortable collections.
function entries() {
  const profile = library.profile
  return [...library.items, { ...profile, id: '@profile' }]
}
let notification
function list(message = '', preserveScroll = false) {
  dirty = false
  if (!preserveScroll) show('library')
  closeMenus()
  $('#message').textContent = message
  clearTimeout(notification)
  if (message) notification = setTimeout(() => ($('#message').textContent = ''), 4500)
  const items = entries()
  const avatar = $('.avatar img')
  avatar.hidden = !library.profile.published.image
  if (!avatar.hidden) avatar.src = '/media/' + library.profile.published.image
  else avatar.removeAttribute('src')
  for (const tab of document.querySelectorAll('[data-tab]')) {
    const key = tab.dataset.tab
    tab.setAttribute('aria-pressed', String(key === view))
    const counter = tab.querySelector('span')
    if (key === 'profile') counter.textContent = library.profile.draft ? 'Draft' : ''
    else if (counter)
      counter.textContent = items.filter(key === 'drafts' ? matches.draft : (i) => i.kind === key).length
  }
  const overview = view === 'overview'
  $('.hero').hidden = !overview
  $('#today').innerHTML =
    icon('calendar') +
    new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  $('#stats').innerHTML = [
    ['published', 'check', 'Published'],
    ['draft', 'draft', 'Drafts'],
    ['featured', 'star', 'Featured'],
  ]
    .map(([status, symbol, title]) => {
      const count = items.filter(matches[status]).length
      const label = status === 'draft' && count === 1 ? 'Draft' : title
      return `<button data-status="${status}">${icon(symbol)}<b>${count}</b> ${label}</button>`
    })
    .join('')
  $('#heading').textContent = overview ? 'Content library' : views[view]
  $('.filter-control').hidden = view === 'drafts'
  filter.querySelector('[value=featured]').hidden = ['article', 'film'].includes(view)
  drawRows()
}
function thumbnail(item, entry) {
  const src = entry.image ? '/media/' + entry.image : item.id === collection ? '/river.webp' : ''
  if (src) return `<img class="thumb" src="${esc(src)}" alt="">`
  const seed = item.id.length
  return `<span class="thumb art tone${seed % 5}">${icon(item.kind)}</span>`
}
function row(item, group, sortable) {
  const entry = item.draft || item.published
  const { kind, id } = item
  if (kind === 'profile') {
    const photo = entry.image ? '/media/' + entry.image : '/mariama.webp'
    return `<div class="row">
      <button class="open" data-id="@profile"><img class="thumb" src="${photo}" alt=""><span class="meta"><span class="title">My profile</span><small>Biography, photo &amp; work experience</small></span></button>
      <span class="kind">${icon('person')}Profile</span>
      <span class="state ${item.draft ? '' : 'live'}">${item.draft ? 'Unpublished edits' : 'Published'}</span>
      <div class="actions"><button class="icon" data-id="@profile" title="Edit" aria-label="Edit my profile">${icon('pen')}</button>
      <a class="icon" href="/about" target="_blank" rel="noopener" title="View on site" aria-label="View profile on site">${icon('external')}</a></div></div>`
  }
  const index = group.indexOf(item)
  const subtitle =
    kind === 'article'
      ? [entry.type, entry.date].filter(Boolean).join(' · ')
      : kind === 'film'
        ? [entry.period, entry.role].filter(Boolean).join(' · ')
        : entry.category
  const status = item.published ? (item.draft ? 'Unpublished edits' : 'Published') : 'Draft'
  const url =
    kind === 'article'
      ? '/insights/' + id
      : '/portfolio/' + (kind === 'film' ? collection + '#films' : id)
  const name = esc(entry.name)
  return `<div class="row">
    <button class="open" data-id="${id}">${thumbnail(item, entry)}
    <span class="meta"><span class="title">${name}${item.published?.featured ? `<span title="Featured on homepage" aria-label="Featured on homepage">${icon('star')}</span>` : ''}</span><small>${esc(subtitle || types[kind].name)}</small></span></button>
    <span class="kind">${icon(kind)}${types[kind].name}</span>
    <span class="state ${item.draft ? '' : 'live'}">${status}</span>
    <div class="actions"><button class="icon" data-id="${id}" title="Edit" aria-label="Edit ${name}">${icon('pen')}</button>
    <details><summary class="icon" aria-label="More actions for ${name}" title="More actions">${icon('more')}</summary>
    <div class="dropdown">
      ${item.published ? `<a target="_blank" rel="noopener" href="${url}">${icon('external')}View on site</a>` : ''}
      <button data-id="${id}">${icon('pen')}Edit ${types[kind].name}</button>
      ${
        sortable
          ? `<button data-move="up" data-id="${id}" ${index === 0 ? 'disabled' : ''}>${icon('up')}Move up</button>
      <button data-move="down" data-id="${id}" ${index === group.length - 1 ? 'disabled' : ''}>${icon('lower')}Move down</button>`
          : ''
      }
    </div></details></div>
  </div>`
}
function drawRows() {
  const term = query.value.trim().toLowerCase()
  const items = entries().filter(inView)
  const visible = items.filter((i) => {
    if (filter.value && !matches[filter.value](i)) return false
    const v = i.draft || i.published
    if (i.kind === 'profile')
      return 'my profile mariama sanyang biography photo work experience'.includes(term)
    return [v.name, v.category, v.type, v.org, v.role, v.period, v.author, types[i.kind].name]
      .join(' ')
      .toLowerCase()
      .includes(term)
  })
  const groups = Object.fromEntries(
    Object.keys(types).map((k) => [k, library.items.filter((i) => i.kind === k)]),
  )
  if (visible.length) {
    $('#rows').innerHTML =
      `<div class="row labels"><span>Title</span><span class="kind">Type</span><span>Status</span><span>Actions</span></div>` +
      visible.map((i) => row(i, groups[i.kind], !term && !filter.value && view !== 'drafts')).join('')
  } else {
    const [title, help, button] = items.length
      ? ['No matches', 'Try another search or clear your filters.', 'Clear filters']
      : view === 'drafts'
        ? [
            'No drafts yet',
            'Save a draft while you work. You’ll find it here when you’re ready to continue.',
          ]
        : view === 'film'
          ? [
              'Add your first documentary',
              'Start with the film title. Add a Google Drive link when the video is ready.',
              'Add documentary',
            ]
          : view === 'article'
            ? [
                'Write your first article',
                'Share your own insights or link to a publication hosted elsewhere.',
                'Start writing',
              ]
            : [
                'Add your first project',
                'Start with a project name and save the details later.',
                'Add project',
              ]
    $('#rows').innerHTML =
      `<div class="empty">${icon(items.length ? 'search' : types[view] ? view : 'draft')}<h2>${title}</h2><p>${help}</p>${button ? `<button class="outline" id="${items.length ? 'clear' : 'first'}">${button}</button>` : ''}</div>`
  }
  for (const menu of document.querySelectorAll('#rows details'))
    menu.ontoggle = () => {
      if (menu.open)
        menu.classList.toggle('above', menu.getBoundingClientRect().bottom + 200 > innerHeight)
    }
  for (const button of document.querySelectorAll('#stats button'))
    button.setAttribute('aria-pressed', button.dataset.status === filter.value)
}
query.oninput = filter.onchange = drawRows
$('#stats').onclick = (e) => {
  const button = e.target.closest('button')
  if (!button) return
  const status = button.dataset.status
  query.value = ''
  filter.value = filter.value === status ? '' : status
  drawRows()
}
$('#reveal').onclick = () => {
  const field = sign.elements.password
  const reveal = field.type === 'password'
  field.type = reveal ? 'text' : 'password'
  $('#reveal').setAttribute('aria-label', reveal ? 'Hide password' : 'Show password')
  $('#reveal').innerHTML = icon(reveal ? 'hidden' : 'eye')
}
async function init() {
  try {
    const session = await request('session')
    if (session.signedIn) {
      library = await request('library')
      list()
    } else {
      setup = session.setup
      $('#welcome').textContent = setup
        ? 'Create the owner password to manage your projects, documentaries and articles. Use at least 12 characters.'
        : 'Sign in to manage your projects, documentaries and articles.'
      $('#confirm').hidden = !setup
      sign.elements.repeat.required = setup
      sign.elements.password.autocomplete = setup ? 'new-password' : 'current-password'
      sign.querySelector('.primary span').textContent = setup ? 'Create password' : 'Sign in'
      show('access')
    }
  } catch (e) {
    $('#loading').textContent = e.message
  }
}
sign.onsubmit = async (e) => {
  e.preventDefault()
  const alert = sign.querySelector('[role=alert]')
  const password = sign.elements.password.value
  if (setup && password !== sign.elements.repeat.value) {
    alert.textContent = 'The passwords don’t match.'
    return
  }
  sign.querySelector('.primary').disabled = true
  try {
    await request('login', { setup, password })
    sign.reset()
    library = await request('library')
    list()
  } catch (e) {
    alert.textContent = e.message
  } finally {
    sign.querySelector('.primary').disabled = false
  }
}
$('#logout').onclick = async () => {
  if (!canLeave()) return
  try {
    await request('logout', {})
    dirty = false
    location.reload()
  } catch (e) {
    window.alert(e.message)
  }
}
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
const fields = {
  name: ['Project name', 140],
  title: ['Page heading', 220, 'Leave blank to use the project name'],
  line: ['Short summary', 180, 'Shown in the portfolio list'],
  category: ['Category', 100],
  role: ['Your role', 140],
  org: ['Organisation', 150],
  period: ['Year or dates', 60],
  description: ['Description', 900],
  detail: ['Project details', 8000],
  url: ['Project link', 2048, 'https://'],
}
function writingFields(v) {
  return `<label>Article title *
    <input name="name" maxlength="200" required value="${esc(v.name)}" placeholder="Give your article a title"></label>
    <div class="writing-meta">
      <label>Type<select name="type"><option>Insight</option><option ${v.type === 'Publication' ? 'selected' : ''}>Publication</option></select></label>
      <label>Author<input name="author" maxlength="160" value="${esc(v.author || 'Mariama Sanyang')}"></label>
    </div>
    <label>Summary<textarea rows="3" name="excerpt" maxlength="360" placeholder="Optional. The article opening is used if left blank.">${esc(v.excerpt)}</textarea></label>
    <div class="composition">
      <div class="body-heading"><label for="article-text">Article text</label><small id="words"></small></div>
      <div class="format" role="group" aria-label="Format article text">
        ${['Heading', 'Bold', 'Italic', 'Quote', 'List', 'Link'].map((name) => `<button type="button" data-format="${name}">${name}</button>`).join('')}
      </div>
      <textarea id="article-text" name="body" rows="16" maxlength="100000" placeholder="Start writing or paste your article here…">${esc(v.body)}</textarea>
      <small>Select text and choose a format. Preview to see the finished article.</small>
    </div>
    <label>Publication date<input type="date" name="date" value="${esc(v.date)}" max="${new Date().toISOString().slice(0, 10)}"><small>Leave blank to use the day you publish.</small></label>
    <label>Original publication or source link<input name="url" type="url" placeholder="https://" maxlength="2048" value="${esc(v.url)}"></label>`
}

function setupWriting() {
  const box = $('#article-text')
  const count = () => {
    const n = box.value.match(/\S+/g)?.filter((word) => !['##', '>', '-'].includes(word)).length || 0
    $('#words').textContent = n + ' word' + (n === 1 ? '' : 's')
  }
  count()
  box.oninput = count
  $('.format').onclick = (e) => {
    const format = e.target.dataset.format
    if (!format) return
    const { selectionStart: start, selectionEnd: end, value } = box
    const selected = value.slice(start, end)
    let prefix = '',
      suffix = '',
      text = selected || format.toLowerCase()
    if (format === 'Link') {
      const href = window.prompt('Paste an HTTPS link')
      if (!href) return
      let address
      try {
        address = new URL(href)
      } catch {}
      if (address?.protocol !== 'https:' || address.username || address.password) {
        window.alert('Enter a link beginning with https://')
        return
      }
      prefix = '['
      suffix = '](' + address.href.replaceAll(')', '%29') + ')'
    } else if (format === 'Bold' || format === 'Italic') {
      prefix = suffix = format === 'Bold' ? '**' : '_'
    } else {
      const marker = { Heading: '## ', Quote: '> ', List: '- ' }[format]
      prefix = (start > 0 && value[start - 1] !== '\n' ? '\n' : '') + marker
      suffix = end < value.length && value[end] !== '\n' ? '\n' : ''
      text = text.replaceAll('\n', '\n' + marker)
    }
    if (value.length - (end - start) + prefix.length + text.length + suffix.length > box.maxLength) {
      window.alert('The article is at its character limit.')
      return
    }
    box.setRangeText(prefix + text + suffix, start, end, 'end')
    box.focus()
    if (!selected) box.setSelectionRange(start + prefix.length, start + prefix.length + text.length)
    box.dispatchEvent(new Event('input', { bubbles: true }))
  }
}

function jobCard(job = {}) {
  return `<section class="job">
    <div class="bar">
      <h3></h3><div class="actions">
        <button type="button" class="icon" data-job="up" title="Move up">${icon('up')}</button>
        <button type="button" class="icon" data-job="down" title="Move down">${icon('lower')}</button>
        <button type="button" class="icon" data-job="remove" title="Remove role">${icon('trash')}</button>
      </div>
    </div>
    <label>Organisation<input data-field="org" maxlength="150" placeholder="Organisation or client" value="${esc(job.org)}"></label>
    <label>Job title<input data-field="role" maxlength="150" placeholder="Your role" value="${esc(job.role)}"></label>
    <label>Dates (optional)<input data-field="period" maxlength="80" placeholder="e.g. April 2025 – present" value="${esc(job.period)}"></label>
  </section>`
}

function profileFields(v) {
  return `<div class="profile-switch">
    <button type="button" data-pane="bio" aria-pressed="true">Biography</button>
    <button type="button" data-pane="experience" aria-pressed="false">Work experience</button>
  </div>
  <div id="bio-pane">
    <button type="button" id="jump-photo">${icon('image')}Change profile picture${icon('lower')}</button>
    <label>Homepage introduction<textarea name="introduction" rows="3" maxlength="280">${esc(v.introduction)}</textarea><small>Appears below your name on the homepage.</small></label>
    <label>Biography<textarea name="bio" rows="7" maxlength="3000">${esc(v.bio)}</textarea><small>Shown on the homepage and About page. Leave a blank line between paragraphs.</small></label>
    <label>More about you (optional)<textarea name="more" rows="5" maxlength="6000">${esc(v.more)}</textarea><small>Only appears on the About page.</small></label>
  </div>
  <div id="experience-pane" hidden>
    <div class="bar"><small>Roles appear on the About page in this order.</small>
    <button type="button" class="outline" id="add-job">${icon('plus')}Add role</button></div>
    <div id="jobs">${v.experience.map(jobCard).join('')}</div>
    <p id="no-jobs">The experience section stays hidden until you add a role.</p>
  </div>`
}

function setupProfile() {
  $('#jump-photo').onclick = () => {
    $('#upload').focus({ preventScroll: true })
    $('#image-label').scrollIntoView({ block: 'start' })
  }
  const jobs = $('#jobs')
  const add = $('#add-job')
  function updateJobs() {
    const count = jobs.children.length
    add.disabled = count >= 50
    $('#no-jobs').hidden = !!count
    Array.from(jobs.children).forEach((el, i) => {
      const label = 'Role ' + (i + 1)
      el.querySelector('h3').textContent = label
      el.querySelector('[data-job=up]').disabled = i === 0
      el.querySelector('[data-job=down]').disabled = i === count - 1
      for (const b of el.querySelectorAll('button')) b.setAttribute('aria-label', label + ', ' + b.title)
    })
  }
  updateJobs()
  $('.profile-switch').onclick = (e) => {
    const button = e.target.closest('[data-pane]')
    if (!button) return
    const history = button.dataset.pane === 'experience'
    $('#bio-pane').hidden = history
    $('#experience-pane').hidden = !history
    for (const b of document.querySelectorAll('[data-pane]'))
      b.setAttribute('aria-pressed', b === button)
  }
  add.onclick = () => {
    jobs.insertAdjacentHTML('afterbegin', jobCard())
    updateJobs()
    jobs.querySelector('input').focus()
    edit.oninput()
  }
  jobs.onclick = (e) => {
    const button = e.target.closest('[data-job]')
    if (!button) return
    const job = button.closest('.job')
    const action = button.dataset.job
    if (action === 'remove') {
      if (
        Array.from(job.querySelectorAll('input')).some((field) => field.value) &&
        !confirm('Remove this role from your profile?')
      )
        return
      job.remove()
    } else if (action === 'up') job.previousElementSibling.before(job)
    else job.nextElementSibling.after(job)
    updateJobs()
    edit.oninput()
    if (action === 'remove') add.focus({ preventScroll: true })
    else {
      job.scrollIntoView({ block: 'nearest' })
      if (!button.disabled) button.focus({ preventScroll: true })
    }
  }
}
function readJobs() {
  return Array.from(document.querySelectorAll('#jobs .job'), (job) =>
    Object.fromEntries(
      Array.from(job.querySelectorAll('[data-field]'), (field) => [field.dataset.field, field.value]),
    ),
  )
}

function openEditor(item, kind = item?.kind) {
  active = kind
  current = item
  dirty = false
  const values = item?.draft || item?.published || {}
  const profile = active === 'profile'
  edit.classList.toggle('profile-edit', profile)
  const article = active === 'article'
  const film = active === 'film'
  edit.reset()
  edit.querySelector('[role=alert]').textContent = ''
  $('#editor h1').textContent = profile ? 'My profile' : (item ? 'Edit ' : 'New ') + types[active].name
  $('#edit-state').textContent = item?.draft
    ? item.published
      ? 'Unpublished edits'
      : 'Draft'
    : item
      ? 'Published'
      : ''
  const cats = [
    ...new Set(
      library.items
        .filter((x) => x.kind === 'project')
        .map((x) => (x.draft || x.published).category)
        .filter(Boolean),
    ),
  ]
  const keys = film ? ['name', 'url', 'description', 'role', 'period'] : Object.keys(fields)
  $('#fields').innerHTML = profile
    ? profileFields(values)
    : article
      ? writingFields(values)
      : keys
          .map((key) => {
            let [label, len, placeholder = ''] = fields[key]
            const required = key === 'name'
            if (film && key === 'url') {
              label = 'Google Drive file link'
              placeholder = 'https://drive.google.com/file/d/…'
            }
            if (film && key === 'name') label = 'Film title'
            const text = esc(values[key])
            const attrs = `name="${key}" maxlength="${len}" placeholder="${placeholder}" ${required ? 'required' : ''}`
            return `<label class="${['category', 'period', 'role', 'org'].includes(key) ? 'half' : ''}">${label}${required ? ' *' : ''}
    ${
      ['description', 'detail'].includes(key)
        ? `<textarea ${attrs} rows="${key === 'detail' ? 6 : 4}">${text}</textarea>`
        : `<input ${attrs} ${key === 'category' ? 'list="categories"' : ''} type="${key === 'url' ? 'url' : 'text'}" value="${text}">`
    }
    ${film && key === 'url' ? '<small>Use a separate file link for each film. Check that viewers can play it while signed out.</small>' : ''}</label>`
          })
          .join('') +
        '<datalist id="categories">' +
        cats.map((c) => `<option value="${esc(c)}"></option>`).join('') +
        '</datalist>'
  edit.elements.alt.value = values.alt || ''
  if (article) setupWriting()
  if (profile) setupProfile()
  $('#image-label').textContent = profile ? 'Profile picture' : 'Cover image'
  $('#image-help').textContent =
    'JPG, PNG or WebP up to 3 MB. ' +
    (profile ? 'Choose a portrait with your face near the centre.' : 'A landscape photo works best.')
  $('#remove').textContent = profile ? 'Restore originals' : 'Remove'
  $('.cover img').alt = profile ? 'Profile picture preview' : 'Cover preview'
  $('#featured').hidden = profile || film || article
  edit.elements.featured.checked = !!values.featured
  $('#hint').textContent = profile
    ? 'A new photo replaces the portraits on the homepage and About page. Preview both pages to check the crop.'
    : article
      ? 'Write an article or choose Publication and add a summary and source link. You can save a draft with just a title.'
      : film
        ? 'Publishing requires a Drive file link. Save a draft with just the title.'
        : 'For publication, include a short summary, category and description. Drafts need only a name.'
  if (item?.published) $('#hint').textContent += ' Saving a draft keeps the published version visible.'
  $('#archive').hidden = profile || !item || item.id === collection
  $('#archive').textContent = item?.published ? 'Unpublish' : 'Delete draft'
  $('#discard').hidden = !(item?.published && item?.draft)
  edit.querySelector('[value=publish]').textContent = item?.published ? 'Publish changes' : 'Publish'
  cover = undefined
  setCover(values.image ? '/media/' + values.image : '')
  show('editor')
  if (profile) {
    for (const tab of document.querySelectorAll('[data-tab]'))
      tab.setAttribute('aria-pressed', tab.dataset.tab === 'profile')
  }
  const firstField = profile ? edit.elements.introduction : edit.elements.name
  firstField.focus({ preventScroll: true })
}
function setCover(src) {
  const img = $('.cover img')
  const original = active === 'profile' && !src
  if (original) img.src = '/mariama.webp'
  else if (src) img.src = src
  else img.removeAttribute('src')
  img.hidden = !src && !original
  $('.cover span').hidden = !img.hidden
  edit.elements.alt.parentElement.hidden = original
  $('#remove').hidden = !src
}
$('#remove').onclick = () => {
  cover = null
  if (active === 'profile') edit.elements.alt.value = ''
  edit.oninput()
  setCover('')
  $('#upload').value = ''
}
$('#upload').onchange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  const err = edit.querySelector('[role=alert]')
  err.textContent = ''
  if (!['image/webp', 'image/jpeg', 'image/png'].includes(file.type) || file.size > 3145728) {
    err.textContent = 'Choose a JPG, PNG or WebP up to 3 MB.'
    e.target.value = ''
    return
  }
  reading = true
  const reader = new FileReader()
  reader.onloadend = () => {
    reading = false
  }
  reader.onerror = () => {
    err.textContent = 'The image could not be read. Try another file.'
  }
  reader.onload = () => {
    if ($('#upload').files[0] !== file) return
    cover = reader.result
    dirty = true
    setCover(cover)
  }
  reader.readAsDataURL(file)
}
function canLeave() {
  return !busy && (!dirty || confirm('Leave without saving these changes?'))
}
edit.oninput = () => {
  $('#edit-state').textContent = 'Unsaved changes'
  dirty = true
}
window.onbeforeunload = (e) => {
  if (dirty) {
    e.preventDefault()
    e.returnValue = true
  }
}
$('#create').onclick = (e) => {
  const button = e.target.closest('[data-add]')
  if (button && !busy) openEditor(null, button.dataset.add)
}
$('#back').onclick = () => {
  if (!canLeave()) return
  if ($('#editor').hidden) {
    view = 'overview'
    resetFilters()
  }
  list()
}
$('#tabs').onclick = (e) => {
  const btn = e.target.closest('[data-tab]')
  if (btn && canLeave()) {
    if (btn.dataset.tab === 'profile') return openEditor(library.profile)
    view = btn.dataset.tab
    resetFilters()
    list()
  }
}
$('#rows').onclick = (e) => {
  const btn = e.target.closest('button')
  if (!btn || busy) return
  if (btn.id === 'clear') {
    resetFilters()
    drawRows()
    query.focus()
    return
  }
  if (btn.id === 'first') return openEditor(null, view)
  if (btn.dataset.id === '@profile') return openEditor(library.profile)
  const item = library.items.find((x) => x.id === btn.dataset.id)
  if (btn.dataset.move) change(btn.dataset.move, item)
  else openEditor(item)
}
async function change(action, item = current) {
  if (busy) return
  if (reading) {
    edit.querySelector('[role=alert]').textContent = 'Please wait for the image to finish loading.'
    return
  }
  const sorting = ['up', 'down'].includes(action)
  const error = sorting ? $('#message') : edit.querySelector('[role=alert]')
  error.textContent = ''
  busy = true
  const cmd = { action, kind: item?.kind || active, id: item?.id, revision: library.revision }
  if (['draft', 'preview', 'publish'].includes(action)) {
    cmd.values = Object.fromEntries(new FormData(edit))
    if (cmd.kind === 'profile') cmd.values.experience = readJobs()
    else cmd.values.featured = edit.elements.featured.checked
    cmd.image = cover
  }
  const area = sorting ? $('#library') : edit
  area.inert = true
  area.setAttribute('aria-busy', 'true')
  try {
    const result = await request('library', cmd)
    if (action === 'preview') {
      const frame = preview.querySelector('iframe')
      frame.onload = () => {
        if (result.filmIndex >= 0)
          frame.contentDocument
            ?.querySelectorAll('.film-list li')
            [result.filmIndex]?.scrollIntoView({ behavior: 'instant', block: 'center' })
      }
      const switcher = $('#preview-page')
      switcher.hidden = !result.home
      $('#preview-title').hidden = !!result.home
      switcher.value = 'html'
      switcher.onchange = () => {
        frame.srcdoc = result[switcher.value]
      }
      frame.srcdoc = result.html
      preview.showModal()
    } else {
      library = result
      if (!sorting) {
        resetFilters()
        if (cmd.kind === 'profile') view = 'overview'
        else if ((view === 'drafts' && action === 'publish') || (types[view] && view !== active))
          view = active
      }
      list(
        {
          draft: 'Draft saved.',
          publish: 'Published to the website.',
          delete: 'Draft deleted.',
          unpublish: 'Unpublished and saved as a draft.',
          discard: 'Draft changes discarded.',
        }[action] || 'Order updated.',
        sorting,
      )
    }
  } catch (e) {
    error.textContent = e.message
  } finally {
    busy = false
    area.inert = false
    area.removeAttribute('aria-busy')
  }
}
edit.onsubmit = (e) => {
  e.preventDefault()
  change(e.submitter?.value || 'draft')
}
$('#archive').onclick = () => {
  const published = !!current.published
  if (
    confirm(
      published
        ? 'Remove this item from the website and keep it as a draft?'
        : 'Permanently delete this draft?',
    )
  )
    change(published ? 'unpublish' : 'delete')
}
$('#discard').onclick = () => {
  if (confirm('Discard the draft and keep the published version?')) change('discard')
}
preview.querySelector('button').onclick = () => preview.close()
preview.onclose = () => {
  $('#preview-page').onchange = null
  preview.querySelector('iframe').onload = null
  preview.querySelector('iframe').removeAttribute('srcdoc')
}
init()
