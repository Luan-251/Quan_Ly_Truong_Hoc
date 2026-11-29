import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const src = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  plugins: [react()],
  // Đọc file .env ở thư mục gốc monorepo (chỉ các biến bắt đầu bằng VITE_ được đưa vào trình duyệt)
  envDir: '../../',
  resolve: {
    alias: {
      '@': src('./src'),
      // Dùng trực tiếp mã nguồn TypeScript của packages/shared (không cần build trước)
      '@school/shared': src('../../packages/shared/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    // Gọi /api/... sẽ được chuyển tới backend NestJS → không vướng CORS khi phát triển
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET ?? 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
