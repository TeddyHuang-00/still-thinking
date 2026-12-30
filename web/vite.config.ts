import { execFileSync } from 'node:child_process'
import { globSync } from 'node:fs'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { fonts } from './fonts.ts'
import { pictures } from './pictures.ts'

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
  plugins: [fonts(), pictures(), svelte(), signed],
  worker: { format: 'es' },
  test: { include: ['src/**/*.test.ts'] },
})
