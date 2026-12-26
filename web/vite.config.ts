import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative paths, so the build works from any folder on any static host.
  base: './',
  plugins: [svelte()],
  worker: { format: 'es' },
  test: { include: ['src/**/*.test.ts'] },
})
