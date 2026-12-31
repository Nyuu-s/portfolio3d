// Finds what the build doesn't see: files missing from public/, and texts missing in one language.
//
//   npm run check
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const errors = []
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))
const filesOf = (folder, extension) => readdirSync(folder, { recursive: true }).filter((name) => name.endsWith(extension)).map((name) => join(folder, name))

// FILES: every '/something.ext' written in the code and in the projects
const paths = new Map() // path -> where it is used
for (const file of ['index.html', ...filesOf('src', '.js'), ...filesOf('src/data/synced', '.html'), 'src/data/synced/projects.json'])
  for (const [, path] of readFileSync(file, 'utf8').matchAll(/["'`](\/[\w./-]+\.\w+)(?:#[\w-]+)?["'`]/g))
    if (!path.startsWith('/src/')) paths.set(path, file)

for (const [path, user] of paths)
  if (!existsSync(join('public', path))) errors.push(`public${path} doesn't exist (used in ${user})`)

// TEXTS: same keys in both languages
const listKeys = (node, prefix = '') => Object.entries(node).flatMap(([name, value]) =>
  typeof value === 'object' && !Array.isArray(value) ? listKeys(value, `${prefix}${name}.`) : `${prefix}${name}`)

const { en, fr } = readJson('src/translations.json')
const keys = { en: new Set(listKeys(en.translation)), fr: new Set(listKeys(fr.translation)) }
for (const key of keys.en) if (!keys.fr.has(key)) errors.push(`No french text for ${key}`)
for (const key of keys.fr) if (!keys.en.has(key)) errors.push(`No english text for ${key}`)

// PROJECTS: the french texts belong to something that exists in portfolio2d
const synced = readJson('src/data/synced/projects.json')
const french = readJson('src/data/fr.json')
const slugs = synced.projects.map(({ slug }) => slug)
for (const kind of ['families', 'tags', 'statuses'])
  for (const key of Object.keys(french[kind])) if (!(key in synced[kind])) errors.push(`src/data/fr.json: no ${kind} named ${key}`)
for (const slug of [...Object.keys(french.projects), ...readdirSync('src/data/fr').map((name) => name.replace('.md', ''))])
  if (!slugs.includes(slug)) errors.push(`src/data/fr: no project named ${slug}`)

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log(`${paths.size} files, ${keys.en.size} texts and ${slugs.length} projects: all there.`)
