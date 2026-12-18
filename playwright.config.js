import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4179';
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.js',
  outputDir: 'output/playwright',
  workers: 2,
  reporter: 'list',
  use: { baseURL, serviceWorkers: 'block', screenshot: 'only-on-failure', actionTimeout: 5000 },
  webServer: { command: 'npm run preview -- --host 127.0.0.1 --port 4179 --strictPort', url: baseURL },
  projects: [
    { name: 'android', use: { browserName: 'chromium', viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true } },
    { name: 'iphone', use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: 'tablet', use: { browserName: 'webkit', viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true } },
    { name: 'desktop', use: { browserName: 'firefox', viewport: { width: 1280, height: 800 } } },
  ],
});
