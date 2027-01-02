import { execFileSync } from 'node:child_process'
import { globSync, readFileSync } from 'node:fs'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { fonts } from './fonts.ts'
import { pictures } from './pictures.ts'
import { named } from './scripts/named.ts'

/** The state of the source that a build comes from. */
function commit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { stdio: 'pipe' }).toString().trim()
  } catch {
    return 'unknown'
  }
}

/** Writes it into the head of every page, where reports about problems find it, too. */
const signed: Plugin = {
  name: 'signed',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { name: 'commit', content: commit() }, injectTo: 'head' },
  ],
}

/** Start fetching the initial styles without blocking the built-in loading screen. */
const loadingScreen: Plugin = {
  name: 'loading-screen',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => html.replaceAll('<link rel="stylesheet"', '<link rel="preload" as="style"'),
  },
}

/**
 * The next release finds the files of this one by their names, so that pages that are
 * still open keep them. Nothing may escape it then, or look like a file and be none.
 */
const findable: Plugin = {
  name: 'findable',
  writeBundle({ dir }, bundle) {
    const names = new Set(
      Object.keys(bundle).flatMap((path) => (path.startsWith('assets/') ? path.slice(7) : [])),
    )
    const texts = Object.keys(bundle).filter((path) => /\.(js|css|html)$/.test(path))
    const found = new Set(texts.flatMap((path) => named(readFileSync(`${dir}/${path}`, 'utf8'))))
    const lost = [...names].filter((name) => !found.has(name))
    const strange = [...found].filter((name) => !names.has(name))
    if (lost.length > 0) this.error(`Nothing names ${lost.join(', ')}`)
    if (strange.length > 0) this.error(`These are no files: ${strange.join(', ')}`)
  },
}

const OFFLINE = 'src/offline-worker.ts'

export default defineConfig({
  // Relative paths, so the build works from any folder on any static host.
  base: './',
  // The same game once for each language, so that search engines find it in all of them.
  build: {
    rolldownOptions: {
      input: [...globSync('{index,*/index}.html', { exclude: ['dist'] }), OFFLINE],
      // Browsers know the worker by its name, so it always has the same one.
      output: {
        entryFileNames: ({ facadeModuleId }) =>
          facadeModuleId?.endsWith(OFFLINE) ? 'offline.js' : 'assets/[name]-[hash].js',
      },
    },
  },
  plugins: [fonts(), pictures(), svelte(), signed, loadingScreen, findable],
  worker: { format: 'es' },
  test: { include: ['src/**/*.test.ts', 'e2e/*.test.ts'] },
})
