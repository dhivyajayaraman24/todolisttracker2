import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

const PORT = 4173;

export default defineConfig({
  testDir: './tests',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  webServer: [
    {
      command: [
        'cd ../frontend',
        '[ -d node_modules ] || npm install',
        'npm run build',
        'cd ../backend',
        'python -m pip install -r requirements.txt',
        'cd ..',
        `python -m uvicorn backend.api.main:app --host 127.0.0.1 --port ${PORT}`,
      ].join(' && '),
      cwd: path.resolve(__dirname),
      url: `http://127.0.0.1:${PORT}/health`,
      reuseExistingServer: false,
      timeout: 180000,
    },
  ],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    headless: true,
    trace: 'on',
    screenshot: 'on',
    video: 'on',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
