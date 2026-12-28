const menu = document.querySelector('#menu')
const nav = document.querySelector('#nav')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  document.body.classList.toggle('menu-open', open)
}
menu.addEventListener('click', () => toggleMenu(!document.body.classList.contains('menu-open')))
nav.addEventListener('click', () => toggleMenu(false))
document.addEventListener('keydown', (event) => {
  if (!document.body.classList.contains('menu-open')) return
  if (event.key === 'Escape') {
    toggleMenu(false)
    menu.focus()
  }
  if (event.key === 'Tab') {
    const last = nav.lastElementChild
    if (event.shiftKey && document.activeElement === menu) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      menu.focus()
    }
  }
})
window.addEventListener('pageshow', () => toggleMenu(false))
matchMedia('(min-width: 761px)').addEventListener('change', () => toggleMenu(false))
document.documentElement.classList.add('js')

function openService() {
  const section = document.getElementById(location.hash.slice(1))
  if (section?.matches('details')) section.open = true
}
openService()
window.addEventListener('hashchange', openService)

const filter = document.querySelector('#filter')
if (filter) {
  const form = filter.form
  form.hidden = false
  const rows = [...document.querySelectorAll('.index li')]
  function applyFilter() {
    let total = 0
    rows.forEach((row) => {
      row.hidden = !!filter.value && row.dataset.category !== filter.value
      if (!row.hidden) row.querySelector('.number').textContent = String(++total).padStart(2, '0')
    })
    form.querySelector('[role=status]').textContent = total + (total === 1 ? ' project' : ' projects')
  }
  window.addEventListener('pageshow', applyFilter)
  filter.addEventListener('change', applyFilter)
}

const form = document.getElementById('contact')
if (form) {
  form.hidden = false
  const email = document.querySelector('.channels a').href
  const status = form.querySelector('[role=status]')
  const service = new URLSearchParams(location.search).get('service')
  const services = [
    'strategic communications',
    'development communication and impact storytelling',
    'public relations',
    'digital communications',
    'project coordination',
  ]
  if (services[service - 1])
    form.elements.message.defaultValue = 'I’d like to discuss ' + services[service - 1] + '. '
  function draft() {
    const fields = Object.fromEntries(new FormData(form))
    return [
      fields.message.trim(),
      '',
      fields.name.trim(),
      fields.organisation.trim(),
      fields.email.trim(),
    ].join('\r\n')
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    status.textContent =
      'Send the draft in your email app. If it didn’t open, copy your message and email me directly.'
    location.href =
      email +
      '?subject=' +
      encodeURIComponent(form.elements.topic.value) +
      '&body=' +
      encodeURIComponent(draft())
  })
  document.querySelector('#copy').addEventListener('click', async () => {
    if (!form.reportValidity()) return
    const text = form.elements.topic.value + '\n\n' + draft()
    try {
      await navigator.clipboard.writeText(text)
      status.textContent = 'Copied. Paste the message into an email to ' + email.slice(7) + '.'
    } catch {
      status.textContent = 'Select and copy your draft below.'
      const box = document.createElement('textarea')
      box.readOnly = true
      box.value = text
      box.setAttribute('aria-label', 'Your email draft')
      status.append(box)
      box.select()
    }
  })
  form.addEventListener('input', () => status.replaceChildren())
}
