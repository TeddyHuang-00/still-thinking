import { execFileSync } from 'node:child_process'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'

/** Tells which state of the source a build comes from. */
function build(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 8)
  try {
    const args = ['rev-parse', '--short=8', 'HEAD']
    return execFileSync('git', args, { stdio: 'pipe' }).toString().trim()
  } catch {
    return 'unknown'
  }
}

export default defineConfig({
  define: { __BUILD__: JSON.stringify(build()) },
  // Relative paths, so the build works from any folder on any static host.
  base: './',
  // The same game twice, so that search engines find it in either language.
  build: { rolldownOptions: { input: ['index.html', 'zh/index.html'] } },
  plugins: [svelte()],
  worker: { format: 'es' },
  test: { include: ['src/**/*.test.ts'] },
})
