const { defineConfig, devices } = require('@playwright/test')

module.exports = defineConfig({
  testDir: './e2e',
  outputDir: '../../.claude/artifacts/e2e-testing',
  expect: { timeout: 20_000 },
  use: { actionTimeout: 20_000 },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
})
