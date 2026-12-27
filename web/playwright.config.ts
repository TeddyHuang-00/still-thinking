import { defineConfig, devices } from '@playwright/test'

const port = 4173

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'], testIgnore: '**/touch.spec.ts' },
    { name: 'firefox', use: devices['Desktop Firefox'], testIgnore: '**/touch.spec.ts' },
    {
      name: 'phone',
      use: devices['Pixel 7'],
      testMatch: ['**/touch.spec.ts', '**/quality.spec.ts'],
    },
  ],
  webServer: {
    // Where the site has been built already, that is what gets tested.
    command: `${process.env.BUILT ? '' : 'pnpm build && '}pnpm preview --port ${port} --strictPort`,
    port,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
})
