import { execSync } from 'node:child_process';

/** Đưa CSDL về dữ liệu mẫu để kiểm thử lặp lại được. */
export default function globalSetup() {
  if (process.env.E2E_SKIP_SEED) return;
  execSync('pnpm db:seed', { stdio: 'inherit' });
}
