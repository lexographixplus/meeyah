import { escape } from './library.js'
import { email, linkedin, defaultProfile } from './content.js'
import {
  link,
  arrow,
  workUrl,
  indexList,
  documentaryFeature,
  filmList,
  expertise,
  pairs,
  impact,
} from './components.js'

import { articleIndex, articlePage } from './articles.js'
function paragraphs(text) {
  return text
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p) => '<p>' + escape(p.trim()).replaceAll('\n', '<br>') + '</p>')
    .join('\n')
}
export function createPages(work, articles = [], profile = defaultProfile()) {
  const introduction = escape(profile.introduction)
  const story = paragraphs(profile.bio)
  const photo = profile.image ? '/media/' + profile.image : ''
  const alt = escape(profile.alt || 'Portrait of Mariama Sanyang')
  const experience = profile.experience.map((job) => [
    escape(job.org),
    escape(job.role),
    escape(job.period),
  ])

  const bySlug = (slug) => work.find((p) => p.slug === slug)
  const community = bySlug('documenting-community-led-development')
  const tekki = bySlug('tekki-fi-youth-employment')
  const collection = work.find((p) => p.films)
  const documentary = documentaryFeature(collection)
  const featured = work.filter((p) => p.featured)
  const home = `<section class="hero">
  <img class="portrait${photo ? ' custom-photo' : ''}" src="${photo || '/portrait.webp'}" width="1312" height="1199" fetchpriority="high" alt="${alt}">
  <div class="intro"><h1><span>Mariama</span> <em>Sanyang</em></h1>
  <p>${introduction}</p>${link(featured.length ? '#work' : '/portfolio', 'Explore my work', 'down')}</div>
</section>
${
  featured.length
    ? `<section class="selection" id="work">
  <div class="section-head"><h2 class="label">Selected work</h2>${link('/portfolio', 'All work')}</div>
  ${indexList(featured)}
</section>`
    : ''
}
${documentary}
<section class="block split profile"><h2>About <em>Mariama</em></h2>
  <div>${story}${link('/about', 'My story & experience')}</div></section>
<section class="block results">${impact}${link('/projects', 'Projects & impact')}</section>
<section class="block"><div class="section-head"><h2>Expertise</h2>${link('/expertise', 'All services')}</div>
  ${expertise()}</section>`

  const about = `<section class="bio block">
  <img src="${photo || '/mariama.webp'}" width="1078" height="1280" alt="${photo ? alt : 'Mariama Sanyang'}">
  <div><h1>About <em>Mariama</em></h1>${story}
  ${paragraphs(profile.more)}
  ${link('/portfolio', 'Explore my work')}</div></section>
  ${experience.length ? `<section class="block"><h2>Professional <em>experience</em></h2>${pairs(experience)}</section>` : ''}
  <section class="block"><h2>Education <em>& training</em></h2>
  ${pairs([
    ['Bachelor of Information Systems', 'University of The Gambia'],
    ['Diploma in Project Management', 'Freedom House / USAID Gambia'],
    ['Certificate in Effective Business Communication', 'Alison'],
    ['Professional development training', 'CorpsAfrica'],
  ])}</section>`

  const portfolio = `<section class="block archive"><h1>Selected <em>work</em></h1>
<form class="filters" hidden><label for="filter">Filter by category</label>
<select id="filter"><option value="">All work</option>${[...new Set(work.map((p) => p.category))].map((c) => `<option>${c}</option>`).join('')}</select>
<span role="status"></span></form>
${indexList(work)}${link('/projects', 'Projects & impact')}</section>`

  function project(p, i) {
    const next = work[(i + 1) % work.length]
    const doc = Boolean(p.films)
    return `<article>
    <div class="block case ${doc || p.image ? 'landscape' : ''}">${p.image ? `<img class="case-cover" src="/media/${p.image}" alt="${p.alt || ''}">` : ''}${link('/portfolio', 'All work', 'back')}
      <h1>${p.title}</h1></div>
    <section class="block split"><div><p class="lead">${p.description}</p>${p.detail ? `<p class="detail">${p.detail}</p>` : ''}
      ${p.url ? link(p.url, 'Visit project') : doc && community ? link(workUrl(community), 'Read about the wider programme') : link('/contact', 'Discuss similar work')}</div>
      ${pairs([['Organisation', p.org], ['Role', p.role], ...(p.period ? [['Period', p.period]] : []), ['Category', p.category]].filter(([, v]) => v))}
    </section>
    ${doc ? filmList(p.films) : ''}
    ${next !== p ? `<a class="next block" href="${workUrl(next)}"><span class="label">Next project</span><span>${next.name} ${arrow()}</span></a>` : ''}
  </article>`
  }

  const projects = `<section class="block results"><h1>Projects <em>& impact</em></h1>
  ${impact}</section>
  <section class="block"><h2>Community-led <em>development</em></h2>
  <p>Across The Gambia, I document projects in education, health, water and sanitation, agriculture, livelihoods, climate action and social inclusion. I also work with the wider CorpsAfrica network in West Africa.</p>
  ${indexList([community, collection].filter(Boolean))}</section>
  <section class="block split"><h2>Training <em>& opportunities</em></h2>
  <div><p>I train and support young people and volunteers in communication, storytelling, branding and visibility.</p>
  <p>At IMVF, I supported communications and monitoring for Tekki-Fi, an EU-funded project focused on youth employment in The Gambia.</p>
  ${tekki ? link(workUrl(tekki), 'Explore Tekki-Fi') : ''}</div></section>`

  const insights = articles.length
    ? articleIndex(articles)
    : `<section class="block insights"><h1>Insights <em>& publications</em></h1>
  <p class="lead">I’ll share field stories, research and reflections on communication and development here. For my latest updates, follow me on LinkedIn.</p>
  ${link(linkedin, 'Follow Mariama on LinkedIn')}</section>${documentary}`

  const consulting = `<section class="block consulting"><h1>Expertise <em>& services</em></h1>
  <p class="lead">I work directly with organisations on communication strategy, storytelling, partnerships and programme delivery. Explore the services below to find the right fit for your project.</p>
  ${expertise()}</section>`

  const privacy = `<section class="block prose"><h1>Privacy</h1>
  <p>This website uses no tracking cookies or analytics. The fonts and images are served from this site.</p>
  <p>The contact form prepares a draft in your email app. The site does not save your form entries. If you send the email, I receive the contact details and message you choose to include so I can respond.</p>
  <p>To ask me to delete a message, email <a href="mailto:${email}">${email}</a>.</p></section>`

  const contact = `<section class="block split contact"><div><h1>Let’s <em>connect</em></h1>
  <p>I’m based in The Gambia and available for international collaboration, consulting and speaking engagements.</p>
  <div class="channels">${link('mailto:' + email, email)} ${link(linkedin, 'LinkedIn')}</div></div>
  <form id="contact" hidden>
    <label>Name<input name="name" autocomplete="name" required maxlength="100"></label>
    <label>Email<input type="email" name="email" autocomplete="email" required maxlength="150"></label>
    <label>Organisation (optional)<input name="organisation" autocomplete="organization" maxlength="150"></label>
    <label>Nature of enquiry<select name="topic">${['Consulting engagement', 'Professional collaboration', 'Speaking engagement', 'Employment opportunity', 'Partnership', 'Other'].map((t) => `<option>${t}</option>`).join('')}</select></label>
    <label>Message<textarea name="message" rows="4" required maxlength="1200"></textarea></label>
    <small>This opens a draft in your email app for you to review and send.</small>
    <div class="actions"><button class="link">Open email draft ${arrow()}</button>
    <button type="button" id="copy">Copy message</button></div>
    <div role="status"></div>
  </form></section>`

  return [
    ['/', 'Home', introduction, home],
    [
      '/about',
      'About',
      'My background in strategic communications, international development, media and hospitality.',
      about,
    ],
    [
      '/expertise',
      'Expertise & services',
      'Consulting in strategic communications, media relations, documentary storytelling, digital content and project coordination.',
      consulting,
    ],
    [
      '/portfolio',
      'Portfolio',
      'Explore my work in communications, documentary production, research and brand visibility in The Gambia.',
      portfolio,
    ],
    [
      '/projects',
      'Projects & impact',
      'Community-led projects, youth employment and training in The Gambia.',
      projects,
    ],
    [
      '/insights',
      'Insights & publications',
      'Updates and reflections on strategic communications and development.',
      insights,
    ],
    [
      '/contact',
      'Contact',
      'Contact Mariama about a project, partnership or speaking engagement.',
      contact,
    ],
    ['/privacy', 'Privacy', 'How this site handles your details.', privacy],
    ...articles.map(articlePage),
    ...work.map((p, i) => [workUrl(p), p.name, p.description, project(p, i)]),
    [
      '/404',
      'Page not found',
      'This page is unavailable.',
      `<section class="block"><h1>Page <em>not found</em></h1>${link('/', 'Back to home', 'back')}</section>`,
    ],
  ]
}
