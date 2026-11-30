import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';

/**
 * Kiểm thử đầu-cuối (e2e). Chạy: `pnpm e2e` (cần PostgreSQL đã chạy: `pnpm db:up`).
 * Trước khi chạy, globalSetup nạp lại dữ liệu mẫu (`prisma db seed`) để mọi tài khoản về trạng thái ban đầu
 * (đặt E2E_SKIP_SEED=1 để bỏ qua). Test chạy tuần tự vì dùng chung một CSDL.
 */
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure', locale: 'vi-VN' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // API (đợi tới khi /api/health trả lời, tránh đăng nhập sớm khi máy chủ chưa sẵn sàng)
      command: 'pnpm dev:api',
      url: 'http://localhost:3000/api/health',
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      // Nhiều lần đăng nhập liên tiếp từ một IP: nâng giới hạn riêng cho môi trường kiểm thử
      env: { LOGIN_RATE_LIMIT: '1000' },
    },
    {
      command: 'pnpm dev:web',
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
