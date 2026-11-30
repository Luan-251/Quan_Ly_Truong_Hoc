// Build giao diện web với địa chỉ API tuyệt đối rồi sao chép vào apps/mobile/www.
// Cách dùng:  VITE_API_URL=https://api.truong.example/api pnpm --filter @school/mobile build:web
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const mobileDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const rootDir = join(mobileDir, '..', '..');
const apiUrl = (process.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');

if (!/^https?:\/\/.+\/api$/.test(apiUrl)) {
  console.error(
    'Thiếu hoặc sai VITE_API_URL. Đặt địa chỉ API đầy đủ, kết thúc bằng /api, ví dụ:\n' +
      '  VITE_API_URL=https://api.truong.example/api pnpm --filter @school/mobile build:web\n' +
      '  (PowerShell) $env:VITE_API_URL="https://api.truong.example/api"; pnpm --filter @school/mobile build:web',
  );
  process.exit(1);
}
if (apiUrl.startsWith('http://') && !/^http:\/\/(localhost|10\.|192\.168\.)/.test(apiUrl)) {
  console.warn(
    'Cảnh báo: API dùng http:// (không mã hóa). Chỉ nên dùng khi thử trong mạng nội bộ.',
  );
}

// shell: true để chạy được pnpm(.cmd) trên Windows; không truyền dữ liệu người dùng vào lệnh
const build = spawnSync('pnpm --filter @school/web build', {
  cwd: rootDir,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, VITE_API_URL: apiUrl },
});
if (build.status !== 0) process.exit(build.status ?? 1);

const dist = join(rootDir, 'apps', 'web', 'dist');
const www = join(mobileDir, 'www');
if (!existsSync(dist)) {
  console.error('Không thấy apps/web/dist sau khi build.');
  process.exit(1);
}
rmSync(www, { recursive: true, force: true });
cpSync(dist, www, { recursive: true });
console.log(`Đã sao chép ${dist} → ${www} (API: ${apiUrl})`);
