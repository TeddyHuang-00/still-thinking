import { defineConfig, devices } from '@playwright/test'

const port = 4173

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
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
    command: `pnpm build && pnpm preview --port ${port} --strictPort`,
    port,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
})
