import { defineConfig, devices } from '@playwright/test'
import { API_URL, APP_URL } from './e2e/settings.ts'

export default defineConfig({
  testDir: './e2e',
  // One backend and database are shared, and some tests change what every user sees.
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: APP_URL, trace: 'retain-on-failure', ...devices['Desktop Chrome'] },
  webServer: [
    { command: 'node e2e/start-backend.mjs', url: `${API_URL}/api/health`, timeout: 240_000 },
    {
      command: 'npm run build && npx vite preview --port 4174 --strictPort',
      url: APP_URL,
      timeout: 120_000,
      env: { API_URL },
    },
  ],
})
