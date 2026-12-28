// Finds what the build doesn't see: files missing from public/, and texts missing in one language.
//
//   npm run check
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { projects } from '../src/data/projects.js'

const errors = []

// FILES: every '/something.ext' written in the code, and the media of the projects
const code = ['index.html', ...readdirSync('src', { recursive: true }).filter((name) => name.endsWith('.js')).map((name) => join('src', name))]
const paths = new Map() // path -> where it is used

for (const file of code)
  for (const [, path] of readFileSync(file, 'utf8').matchAll(/["'`](\/[\w./-]+\.\w+)(?:#[\w-]+)?["'`]/g))
    if (!path.startsWith('/src/')) paths.set(path, file)

for (const { key, content } of projects)
  for (const { image, video } of content) {
    const path = image ?? video
    if (path?.startsWith('/')) paths.set(path, `project ${key}`)
  }

for (const [path, user] of paths)
  if (!existsSync(join('public', path))) errors.push(`public${path} doesn't exist (used in ${user})`)

// TEXTS: same keys in both languages
const listKeys = (node, prefix = '') => Object.entries(node).flatMap(([name, value]) =>
  typeof value === 'object' && !Array.isArray(value) ? listKeys(value, `${prefix}${name}.`) : `${prefix}${name}`)

const { en, fr } = JSON.parse(readFileSync('src/translations.json', 'utf8'))
const keys = { en: new Set(listKeys(en.translation)), fr: new Set(listKeys(fr.translation)) }
for (const key of keys.en) if (!keys.fr.has(key)) errors.push(`No french text for ${key}`)
for (const key of keys.fr) if (!keys.en.has(key)) errors.push(`No english text for ${key}`)

// TEXTS: the ones used by each project
for (const { key, content } of projects) {
  const names = ['menutitle', 'title', 'shortDesc', ...content.map(({ text, list }) => text ?? list).filter(Boolean)]
  for (const name of names)
    if (!keys.en.has(`Projects.${key}.${name}`)) errors.push(`No text for Projects.${key}.${name}`)
}

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log(`${paths.size} files and ${keys.en.size} texts: all there.`)
