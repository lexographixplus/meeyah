import { checkDrive, escape } from './library.js'
import { email, linkedin, services } from './content.js'

export const arrow = (direction = 'out') =>
  `<svg class="arrow ${direction}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M4 20 20 4M4 4h16v16"/></svg>`
export const link = (href, label, direction) =>
  `<a class="link" href="${href}">${label} ${arrow(direction)}</a>`
export const counter = (n) => String(n).padStart(2, '0')
export const workUrl = (p) => '/portfolio/' + p.slug
const mark =
  '<a href="/" class="mark" aria-label="Mariama Sanyang home"><img src="/ms.svg" alt="" width="72" height="76"></a>'
const navigation = [
  ['/about', 'About'],
  ['/portfolio', 'Work'],
  ['/insights', 'Insights'],
  ['/contact', 'Contact'],
]
function header(path) {
  const links = navigation
    .map(
      ([href, title]) =>
        `<a href="${href}" ${path === href ? 'aria-current="page"' : ''}>${title}${title === 'Contact' ? arrow() : ''}</a>`,
    )
    .join('')
  return `<a class="skip" href="#main">Skip to content</a>
  <header>${mark}
    <button id="menu" aria-expanded="false" aria-controls="nav" aria-label="Open menu"><span></span><span></span></button>
    <nav id="nav" aria-label="Main">${links}<a class="mobile" href="/expertise">Expertise</a><a class="mobile" href="/projects">Projects &amp; impact</a></nav>
  </header>`
}
export function layout(path, title, description, body) {
  const home = path === '/'
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${home ? 'Mariama Sanyang | Strategic Communications &amp; International Development' : title + ' | Mariama Sanyang'}</title>
<meta name="description" content="${description}">
<meta name="theme-color" content="#24000b">
<link rel="icon" href="/ms.svg" type="image/svg+xml">
<link rel="canonical" href="https://mariamasanyang.com${path}">
<link rel="preload" href="/fonts/bodoni-moda-latin-400-normal.woff2" as="font" crossorigin>
<link rel="preload" href="/fonts/bodoni-moda-latin-400-italic.woff2" as="font" crossorigin>
<link rel="stylesheet" href="/site.css">
<script src="/site.js" defer></script>
</head>
<body class="${home ? 'home' : 'inner'}">
${header(path)}
<main id="main">${body}</main>
<footer>
  ${path != '/contact' ? `<div class="closing"><a href="/contact">Let’s <em>connect</em> ${arrow()}</a><div><a href="mailto:${email}">${email}</a> ${link(linkedin, 'LinkedIn')}</div></div>` : ''}
  <div class="footnav">${mark}<nav aria-label="Footer">${[...navigation, ['/expertise', 'Expertise'], ['/projects', 'Projects & impact'], ['/privacy', 'Privacy']].map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}</nav></div>
  <div class="credits"><span>© ${new Date().getFullYear()} Mariama Sanyang</span><a href="https://lexographixplus.com/">Site by LexoGraphix Plus</a></div>
</footer></body></html>`
}
export function indexList(items) {
  return `<ul class="index">${items
    .map(
      (p, i) => `<li data-category="${p.category}">
    <a href="${workUrl(p)}"><span class="number">${counter(i + 1)}</span><span class="name">${p.name}</span>
    <span class="summary"><span>${p.line}</span><span aria-hidden="true" class="project-role">${p.role || p.category}${p.period ? ' · ' + p.period : ''}</span></span>${arrow()}</a></li>`,
    )
    .join('')}</ul>`
}
export function filmList(films) {
  if (!films.length) return ''
  const rows = films.map(({ title, url, description, period, role, image, alt }, i) => {
    if (!title?.trim()) throw new Error('A film title is required.')
    const tag = url ? 'a' : 'div'
    const attrs = url
      ? `href="${escape(checkDrive(url))}" target="_blank" rel="noopener noreferrer"`
      : ''
    const info = [period, role].filter(Boolean).map(escape).join(' · ')
    return `<li><${tag} ${attrs} class="film-row">
      ${image ? `<img loading="lazy" src="/media/${image}" alt="${escape(alt || '')}">` : `<span class="number">${counter(i + 1)}</span>`}
      <div><span class="name">${escape(title.trim())}</span>
      ${info ? `<small>${info}</small>` : ''}
      ${description ? `<p>${escape(description)}</p>` : ''}</div>
      ${url ? `<span class="watch">Watch on Google Drive ${arrow()}</span>` : ''}</${tag}></li>`
  })
  return `<section id="films" class="selection" aria-labelledby="films-title">
    <div class="section-head"><h2 class="label" id="films-title">Documentaries</h2></div>
    <ul class="film-list">${rows.join('')}</ul></section>`
}

export function documentaryFeature(filmProject) {
  const hasFilms = filmProject.films.length > 0
  return `<a href="${workUrl(filmProject)}${hasFilms ? '#films' : ''}" class="film">
  <img loading="lazy" width="1942" height="809" src="${filmProject.image ? '/media/' + filmProject.image : '/river.webp'}" alt="${filmProject.alt || ''}">
  <div><span class="label">Documentary</span>
  <h2>${filmProject.title.replace('Community-led development <em>in The Gambia</em>', 'Community-led<br>development<br><em>in The Gambia</em>')}</h2>
  <span class="link">${hasFilms ? 'Browse films' : 'Explore the project'} ${arrow()}</span></div></a>`
}
export function expertise() {
  return services
    .map(
      ([title, text, items], i) => `<details id="service-${i + 1}">
    <summary><span class="number">${counter(i + 1)}</span>${title}<span class="plus" aria-hidden="true"></span></summary>
    <div class="service"><p>${text}</p><ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>
    ${link('/contact?service=' + (i + 1), 'Enquire about this service')}</div></details>`,
    )
    .join('')
}
export function pairs(rows) {
  return `<dl class="pairs">${rows.map(([key, value, extra]) => `<div><dt>${key}</dt><dd>${value}${extra ? `<small>${extra}</small>` : ''}</dd></div>`).join('')}</dl>`
}
export const impact = `<div class="impact"><div><strong>125</strong> Community development projects supported with communications and documentation through CorpsAfrica.</div><div><strong>100+</strong> Young people and volunteers trained and supported in communication, storytelling, branding and visibility.</div></div>`
