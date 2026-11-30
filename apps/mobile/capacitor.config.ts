import type { CapacitorConfig } from '@capacitor/cli';

/**
 * App Android/iOS bọc giao diện web (apps/web) đã build, sao chép vào thư mục `www`.
 * `androidScheme: 'https'` → app chạy ở https://localhost (Android) / capacitor://localhost (iOS):
 * hai origin này phải có trong CORS_ORIGINS của API (xem docs/mobile.md).
 */
const config: CapacitorConfig = {
  appId: 'vn.edu.saomai.truonghoc',
  appName: 'Sao Mai',
  webDir: 'www',
  server: {
    androidScheme: 'https',
  },
};

export default config;
