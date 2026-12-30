// Writes the page of each language, and the sitemap that names them all, from one template.
// Run `pnpm pages` after changing the template or its words. A test compares the results.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { argv } from 'node:process'
import { fileURLToPath } from 'node:url'
import { format, resolveConfig } from 'prettier'
import { folder, languages, SITE, words, type Language } from './pages/words.ts'

const web = new URL('..', import.meta.url)
/** What search engines are to show to whom. Whoever speaks none of them gets English. */
const versions: [audience: string, language: Language][] = [
  ...languages.map((language): [string, Language] => [language, language]),
  ['x-default', 'en'],
]

const alternates = versions.map(
  ([audience, language]) =>
    `<link rel="alternate" hreflang="${audience}" href="${SITE}${folder(language)}" />`,
)

function page(template: string, language: Language): string {
  const { locale, name, kind, genre, ...rest } = words[language]
  const others = languages.filter((other) => other !== language)
  const all: Record<string, string> = {
    ...rest,
    name,
    alias: name === 'Still Thinking' ? words.zh.name : 'Still Thinking',
    title: `${name} - ${kind}`,
    address: SITE + folder(language),
    picture: `${SITE}preview${language === 'en' ? '' : `-${language}`}.png`,
    alternates: alternates.join('\n'),
    locales: [
      `<meta property="og:locale" content="${locale}" />`,
      ...others.map(
        (other) => `<meta property="og:locale:alternate" content="${words[other].locale}" />`,
      ),
    ].join('\n'),
    genre: JSON.stringify(genre),
    tags: JSON.stringify(languages.map((one) => words[one].tag)),
  }
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => all[name]!)
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${languages
  .map(
    (language) => `  <url>
    <loc>${SITE}${folder(language)}</loc>
${alternates.map((link) => `    ${link.replace('<link', '<xhtml:link')}`).join('\n')}
  </url>`,
  )
  .join('\n')}
</urlset>
`

/** Every file with what is to be in it. */
export async function pages(): Promise<[path: string, content: string][]> {
  const template = await readFile(new URL('scripts/pages/template.html', web), 'utf8')
  const style = await resolveConfig(fileURLToPath(new URL('index.html', web)))
  const written = languages.map(async (language): Promise<[string, string]> => [
    `${folder(language)}index.html`,
    await format(page(template, language), { ...style, parser: 'html' }),
  ])
  return [...(await Promise.all(written)), ['public/sitemap.xml', sitemap]]
}

if (argv[1] === fileURLToPath(import.meta.url)) {
  for (const [path, content] of await pages()) {
    const file = new URL(path, web)
    await mkdir(new URL('.', file), { recursive: true })
    await writeFile(file, content)
  }
}
