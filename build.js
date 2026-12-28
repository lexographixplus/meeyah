import { cpSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { dataPath, readLibrary } from './src/library.js'
import { render } from './src/render.js'

const { output, media } = render(readLibrary())
// Rebuild only the generated collections and media to remove unpublished URLs.
for (const dir of ['dist/portfolio', 'dist/insights', 'dist/media'])
  rmSync(dir, { recursive: true, force: true })
cpSync('public', 'dist', { recursive: true })
for (const [path, content] of output) {
  if (path === '/sitemap.xml') {
    writeFileSync('dist' + path, content)
    continue
  }
  mkdirSync('dist' + path, { recursive: true })
  writeFileSync('dist' + path + '/index.html', content)
  if (path === '/404') writeFileSync('dist/404.html', content)
}
for (const image of media) cpSync(join(dataPath, 'media', image), join('dist/media', image))
console.log('Built ' + (output.size - 1) + ' pages in dist/')
