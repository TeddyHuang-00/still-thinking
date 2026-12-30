import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.PORT ?? 4173)

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Only to end what would never end. How fast it is depends on the machine.
  timeout: 180_000,
  expect: { timeout: Number(process.env.PATIENCE ?? 30_000) },
  use: {
    baseURL: `http://localhost:${port}`,
    timezoneId: 'UTC',
    trace: 'retain-on-failure',
    // Tests tell the network what to do, which a cache in between wouldn't notice.
    serviceWorkers: 'block',
  },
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
