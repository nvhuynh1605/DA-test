import { defineConfig, devices } from '@playwright/test';

/**
 * Kiểm thử E2E (Playwright) — cần backend đang chạy, xem SETUP.md → "Kiểm thử E2E".
 *   E2E_API_URL     API backend (mặc định http://localhost:8080/api)
 *   E2E_WEB_URL     frontend (mặc định http://localhost:5173 — tự chạy `vite` nếu chưa chạy)
 *   E2E_CHANNEL     dùng trình duyệt đã cài sẵn thay cho Chromium của Playwright, vd `chrome`
 */
const WEB_URL = process.env.E2E_WEB_URL ?? 'http://localhost:5173';
const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8080/api';
const CI = !!process.env.CI;

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // Các test dùng chung 1 database (tồn kho, báo cáo...) => chạy tuần tự cho kết quả ổn định
  workers: 1,
  fullyParallel: false,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: WEB_URL,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    viewport: { width: 1366, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.E2E_CHANNEL } }],
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: WEB_URL,
    reuseExistingServer: !CI,
    timeout: 120_000,
    env: { VITE_API_URL: API_URL },
  },
});
