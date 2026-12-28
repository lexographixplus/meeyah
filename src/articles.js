import { escape } from './library.js'
import { arrow, link } from './components.js'

const dates = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' })

// Only the formatting controls below produce HTML. Text and link labels stay literal.
function inline(text) {
  const tokens = /\*\*([^*\n]+)\*\*|_([^_\n]+)_|\[([^\[\]\n]+)\]\((https:\/\/[^\s)]+)\)/g
  let html = '',
    cursor = 0
  for (const m of text.matchAll(tokens)) {
    html += escape(text.slice(cursor, m.index))
    cursor = m.index + m[0].length
    if (m[1]) html += '<strong>' + escape(m[1]) + '</strong>'
    else if (m[2]) html += '<em>' + escape(m[2]) + '</em>'
    else {
      let url
      try {
        url = new URL(m[4])
      } catch {
        /* Incomplete links stay visible as text. */
      }
      html +=
        url?.protocol === 'https:' && !url.username && !url.password
          ? '<a href="' + escape(url.href) + '">' + escape(m[3]) + '</a>'
          : escape(m[0])
    }
  }
  return html + escape(text.slice(cursor))
}

export function articleBody(text) {
  const lines = text.split(/\r?\n/)
  const blocks = []
  let bullets = []
  function flush() {
    if (bullets.length) blocks.push('<ul>' + bullets.join('') + '</ul>')
    bullets = []
  }
  for (const raw of lines) {
    const line = raw.trim()
    if (line.startsWith('- ')) {
      bullets.push('<li>' + inline(line.slice(2)) + '</li>')
      continue
    }
    flush()
    if (!line) continue
    if (line.startsWith('## ')) blocks.push('<h2>' + inline(line.slice(3)) + '</h2>')
    else if (line.startsWith('> ')) blocks.push('<blockquote>' + inline(line.slice(2)) + '</blockquote>')
    else blocks.push('<p>' + inline(line) + '</p>')
  }
  flush()
  return blocks.join('\n')
}

export function publishedArticles(state) {
  return state.items
    .filter((i) => i.kind === 'article' && i.published)
    .map(({ id, published: a }) => {
      const plain = a.body
        .replace(/^(## |> |- )/gm, '')
        .replace(/\[([^\[\]\n]+)\]\(https:\/\/[^\s)]+\)/g, '$1')
        .replace(/\*\*|_/g, '')
        .replace(/\s+/g, ' ')
        .trim()
      const summary =
        a.excerpt || (plain.length <= 175 ? plain : plain.slice(0, 174).replace(/\s+\S*$/, '') + '…')
      return {
        path: '/insights/' + id,
        title: escape(a.name),
        summary: escape(summary),
        author: escape(a.author),
        type: a.type,
        date: a.date,
        body: articleBody(a.body),
        source: escape(a.url),
        image: a.image,
        alt: escape(a.alt),
        intro: escape(a.excerpt),
        minutes: Math.max(1, Math.ceil(plain.split(' ').length / 220)),
      }
    })
}
function meta(a) {
  return `<div class="story-meta"><span>${a.type}</span><time datetime="${a.date}">${dates.format(new Date(a.date))}</time>${a.body ? `<span>${a.minutes} min read</span>` : ''}</div>`
}
export function articleIndex(articles) {
  return `<section class="block journal"><h1>Insights <em>& publications</em></h1>
    <div class="stories">${articles
      .map(
        (a) => `<a class="story-row" href="${a.path}">
    ${a.image ? `<img loading="lazy" src="/media/${a.image}" alt="${a.alt}">` : ''}
    <div>${meta(a)}<h2>${a.title}</h2><p>${a.summary}</p></div>${arrow()}</a>`,
      )
      .join('')}</div>
  </section>`
}
export function articlePage(a) {
  return [
    a.path,
    a.title,
    a.summary,
    `<article class="block reading">
    ${link('/insights', 'All insights & publications', 'back')}
    <div class="story-head"><h1>${a.title}</h1>
    <p class="author">By ${a.author}</p>${meta(a)}</div>
    ${a.image ? `<img class="story-cover" src="/media/${a.image}" alt="${a.alt}">` : ''}
    <div class="story-copy">${a.intro ? `<p class="standfirst">${a.intro}</p>` : ''}
    ${a.body}
    ${a.source ? link(a.source, a.type === 'Publication' ? 'Read the original publication' : 'View source') : ''}</div>
    <div class="story-end">${link('/insights', 'More insights & publications')}</div>
  </article>`,
  ]
}
