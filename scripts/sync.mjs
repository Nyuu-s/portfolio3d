// Copies the projects of portfolio2d, which is the reference, into this site.
//
//   npm run sync                       from GitHub (main branch)
//   npm run sync -- ../portfolio2d     from a folder on this computer, even if it is not pushed
//
// Written by this script, never edit by hand:
//   src/data/synced/projects.json      list of projects, tags and statuses
//   src/data/synced/media.json         version of each image and video, to copy only the new ones
//   src/data/synced/en, fr/*.html      text of each project, from its README
//   public/synced/                     only the images and videos used by the cards and the texts
//
// portfolio2d is only in english. The french texts are here: src/data/fr.json and src/data/fr/<slug>.md
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import tailwindColors from 'tailwindcss/colors.js'
import rehypeKatex from 'rehype-katex'
import rehypeStringify from 'rehype-stringify'
import remarkGemoji from 'remark-gemoji'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'

const REPO = 'https://github.com/Nyuu-s/portfolio2d'
const DATA = 'src/data/synced'
const MEDIA = 'public/synced'
const FRENCH = 'src/data/fr'

const temp = mkdtempSync(join(tmpdir(), 'portfolio2d-'))
process.on('exit', () => rmSync(temp, { recursive: true, force: true }))

const warnings = []

// ---------- 1. read portfolio2d ----------

const folder = process.argv[2]
const source = folder ? resolve(folder) : join(temp, 'repo')
const git = (...args) => execFileSync('git', ['-C', source, ...args], { stdio: ['ignore', 'pipe', 'inherit'] }).toString()

if (!folder) {
  console.log(`Reading ${REPO}`)
  // Without the content of the files: only the ones we need are downloaded after. They are chosen with
  // sparse-checkout, which asks for all of them at once ("git checkout -- <files>" asks for them one by one).
  execFileSync('git', ['clone', '--quiet', '--depth', '1', '--filter=blob:none', '--no-checkout', REPO, source], { stdio: 'inherit' })
  git('sparse-checkout', 'set', '--no-cone', '/src/data/', '/src/assets/status.json', '/tailwind.config.cjs')
  git('checkout', '--quiet')
} else if (!existsSync(join(source, 'src/data/projects.json'))) {
  console.error(`${source} is not portfolio2d: there is no src/data/projects.json in it`)
  process.exit(1)
}

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))

// Its own code is used to understand its data. Node wants the extension of the files, Vite doesn't.
const code = join(temp, 'code')
mkdirSync(code)
writeFileSync(join(code, 'package.json'), '{"type":"module"}')
const load = (name) => import(pathToFileURL(join(code, name)))
for (const name of ['tags.js', 'families.js', 'media.js', 'repo.js'])
  writeFileSync(join(code, name), readFileSync(join(source, 'src/data', name), 'utf8').replace(/from '\.\/(\w+)'/g, "from './$1.js'"))
const { TAGS } = await load('tags.js')
const { FAMILIES, compareTags } = await load('families.js')
const { classifyMedia } = await load('media.js')
const { githubUrl } = await load('repo.js')

const rawProjects = readJson(join(source, 'src/data/projects.json'))
const rawStatuses = readJson(join(source, 'src/assets/status.json'))
const tailwindConfig = readFileSync(join(source, 'tailwind.config.cjs'), 'utf8')

// ---------- 2. list of projects ----------

// 'bg-amber-300' -> '#fcd34d'
function tagColor(className = '') {
  const [, name, shade] = className.match(/^bg-([a-z]+)-(\d+)$/) ?? []
  return tailwindColors[name]?.[shade] ?? '#d1d5db'
}

// 'text-status-on' -> '#04C9C0', written in its Tailwind config
function statusColor(className) {
  const name = className.replace('text-', '')
  return tailwindConfig.match(new RegExp(`'${name}'\\s*:\\s*'(#[0-9a-fA-F]{3,8})'`))?.[1] ?? '#ffffff'
}

const byOrder = (entries) => Object.entries(entries).sort(([, a], [, b]) => a.order - b.order)

const list = {
  families: Object.fromEntries(byOrder(FAMILIES).map(([key, { label, color }]) => [key, { label, color: tagColor(color) }])),
  tags: Object.fromEntries(Object.entries(TAGS).map(([key, { label, family }]) => [key, { label, family }])),
  statuses: Object.fromEntries(byOrder(rawStatuses).map(([key, { label, color }]) => [key, { label, color: statusColor(color) }])),
  // Same order as portfolio2d: the current ones first, then by status
  projects: rawProjects
    .toSorted((a, b) => Boolean(b.focus) - Boolean(a.focus) || rawStatuses[a.status].order - rawStatuses[b.status].order)
    .map(({ slug, title, summary, status, tags, repo, updated, image }) => ({
      slug, title, summary: summary.trim(), status, tags: tags.toSorted(compareTags), link: githubUrl(repo) ?? undefined, updated,
      image: image && `/synced/images/${image}`,
    })),
}

// ---------- 3. texts: markdown -> html ----------

const media = new Set() // files of src/assets used by the cards and the texts

function setElement(node, tagName, properties, children = []) {
  Object.assign(node, { tagName, properties, children })
}

// Same rules as src/components/Markdown.jsx in portfolio2d
function adaptToSite({ name }) {
  return (tree) => visit(tree, 'element', (node) => {
    const { tagName, properties } = node

    // The title of the page is the h1
    if (/^h[1-5]$/.test(tagName)) node.tagName = `h${Number(tagName[1]) + 1}`

    if (tagName === 'a') {
      if (/^https?:/i.test(properties.href)) Object.assign(properties, { target: '_blank', rel: 'noreferrer' })
      else if (!/^mailto:/i.test(properties.href)) setElement(node, 'span', {}, node.children)
    }

    if (tagName === 'img') {
      const { src, alt } = properties
      const item = classifyMedia(src)
      if (item.kind === 'youtube') {
        const list = item.list ? `?list=${item.list}` : ''
        return setElement(node, 'iframe', {
          src: `https://www.youtube-nocookie.com/embed/${item.id}${list}`, title: alt || 'YouTube video', loading: 'lazy', allowFullScreen: true,
        })
      }
      if (item.name) {
        const file = `${item.kind}s/${item.name}`
        if (!hasAsset(file)) warnings.push(`${name}: ${item.name} doesn't exist in portfolio2d`)
        media.add(file)
      }
      const url = item.url ?? `/synced/${item.kind}s/${item.name}`
      if (item.kind === 'video') setElement(node, 'video', { src: url, controls: true, loop: true, playsInline: true, preload: 'metadata' })
      else setElement(node, 'img', { src: url, alt: alt ?? '', loading: 'lazy', className: item.size ? [item.size] : undefined })
    }
  })
}

// Files of src/assets with their git hash, to know which ones changed without downloading them
const assets = new Map(folder ? [] : git('ls-tree', '-r', 'HEAD', 'src/assets').trim().split('\n').map((line) => {
  const [info, path] = line.split('\t')
  return [path.replace('src/assets/', ''), info.split(' ')[2]]
}))
const hasAsset = (file) => folder ? existsSync(join(source, 'src/assets', file)) : assets.has(file)

const render = (markdown, name) => unified()
  .use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkGemoji)
  .use(remarkRehype) // the raw html of a README is ignored
  .use(rehypeKatex, { output: 'mathml' }) // formulas drawn by the browser, without the css and fonts of KaTeX
  .use(adaptToSite, { name })
  .use(rehypeStringify)
  .processSync(markdown).toString() + '\n'

// Some READMEs only repeat the summary, which is already on the page
const isOnlySummary = (html, summary) => html.replace(/<[^>]+>/g, '').trim() === summary.trim()

for (const { slug, image } of rawProjects) {
  if (!image) continue
  const file = `images/${image}`
  media.add(file)
  if (!hasAsset(file)) warnings.push(`${slug}: ${image} doesn't exist in portfolio2d`)
}

const pages = new Map() // 'en/coib.html' -> html
for (const { slug, summary } of list.projects) {
  const readme = join(source, `src/data/readmes/${slug}.md`)
  if (existsSync(readme)) {
    const html = render(readFileSync(readme, 'utf8'), slug)
    if (!isOnlySummary(html, summary)) pages.set(`en/${slug}.html`, html)
  }
  const frenchText = join(FRENCH, `${slug}.md`)
  if (existsSync(frenchText)) pages.set(`fr/${slug}.html`, render(readFileSync(frenchText, 'utf8'), frenchText))
}

// ---------- 4. what changed ----------

const before = existsSync(`${DATA}/projects.json`) ? readJson(`${DATA}/projects.json`).projects : []
const oldPage = (file) => existsSync(join(DATA, file)) ? readFileSync(join(DATA, file), 'utf8') : undefined
const french = readJson(`${FRENCH}.json`).projects
const frenchToReview = []

for (const project of list.projects) {
  const { slug } = project
  const old = before.find((other) => other.slug === slug)
  const page = `en/${slug}.html`
  const textChanged = oldPage(page) !== pages.get(page)
  if (!old) console.log(`  new      ${slug}`)
  else if (textChanged || JSON.stringify(old) !== JSON.stringify(project)) console.log(`  changed  ${slug}`)

  if (!(slug in french)) warnings.push(`${slug}: no french summary in ${FRENCH}.json, it will be in english`)
  else if (old && (old.summary !== project.summary || (textChanged && pages.has(`fr/${slug}.html`)))) frenchToReview.push(slug)
}
for (const { slug } of before)
  if (!list.projects.some((project) => project.slug === slug)) console.log(`  removed  ${slug}`)
for (const slug of new Set([...Object.keys(french), ...readdirSync(FRENCH).map((name) => name.replace('.md', ''))]))
  if (!list.projects.some((project) => project.slug === slug)) warnings.push(`${slug}: not in portfolio2d anymore, its french text can be deleted`)

// ---------- 5. write ----------

const oldVersions = existsSync(`${DATA}/media.json`) ? readJson(`${DATA}/media.json`) : {}
rmSync(DATA, { recursive: true, force: true })
mkdirSync(DATA, { recursive: true })
writeFileSync(`${DATA}/projects.json`, `${JSON.stringify(list, null, 2)}\n`)
for (const [file, html] of pages) {
  mkdirSync(dirname(join(DATA, file)), { recursive: true })
  writeFileSync(join(DATA, file), html)
}

// Files that are not used anymore
const existing = existsSync(MEDIA) ? readdirSync(MEDIA, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()) : []
for (const entry of existing) {
  const file = join(entry.parentPath, entry.name).replaceAll('\\', '/').replace(`${MEDIA}/`, '')
  if (!media.has(file)) rmSync(join(MEDIA, file))
}

// The version is the git hash in portfolio2d: here the videos can be different, see scripts/videos.mjs
const versionOf = (file) => assets.get(file)
  ?? execFileSync('git', ['hash-object', '--no-filters', join(source, 'src/assets', file)]).toString().trim()
const versions = Object.fromEntries([...media].filter(hasAsset).sort().map((file) => [file, versionOf(file)]))
writeFileSync(`${DATA}/media.json`, `${JSON.stringify(versions, null, 2)}\n`)

const toCopy = Object.keys(versions).filter((file) => versions[file] !== oldVersions[file] || !existsSync(join(MEDIA, file)))
if (toCopy.length > 0) {
  if (!folder) git('sparse-checkout', 'add', ...toCopy.map((file) => `/src/assets/${file}`))
  for (const file of toCopy) {
    mkdirSync(dirname(join(MEDIA, file)), { recursive: true })
    copyFileSync(join(source, 'src/assets', file), join(MEDIA, file))
    console.log(`  media    ${file}`)
  }
  if (toCopy.some((file) => file.endsWith('.mp4'))) spawnSync('node', ['scripts/videos.mjs'], { stdio: 'inherit' })
}

if (frenchToReview.length > 0)
  console.log(`\nThe english text changed, check the french one (${FRENCH}.json and ${FRENCH}/):\n  ${frenchToReview.join(', ')}`)
if (warnings.length > 0) console.log(`\n${warnings.join('\n')}`)
console.log(`\n${list.projects.length} projects, ${pages.size} texts, ${Object.keys(versions).length} images and videos.`)
