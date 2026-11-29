// Cài Git hooks (Husky) khi chạy `pnpm install` trên máy dev.
// Bỏ qua trong CI / Docker (không có thư mục .git hoặc không cài devDependencies).
if (process.env.CI === 'true' || process.env.NODE_ENV === 'production') process.exit(0);
try {
  const husky = (await import('husky')).default;
  const msg = husky();
  if (msg) console.log(msg);
} catch {
  // husky chưa được cài (VD: cài với --prod) → bỏ qua
}
