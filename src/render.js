import { publishedArticles } from './articles.js'
import { publishedWork } from './library.js'
import { createPages } from './pages.js'
import { layout } from './components.js'

export function render(state) {
  const work = publishedWork(state)
  const pages = createPages(work, publishedArticles(state), state.profile?.published)
  const output = new Map(pages.map((page) => [page[0], layout(...page)]))
  const urls = pages
    .filter(([path]) => path != '/404')
    .map(([path]) => '<url><loc>https://mariamasanyang.com' + path + '</loc></url>')
  output.set(
    '/sitemap.xml',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join('\n') + '</urlset>',
  )
  const media = new Set(state.items.map((x) => x.published?.image).filter(Boolean))
  if (state.profile?.published.image) media.add(state.profile.published.image)
  return { output, media }
}
