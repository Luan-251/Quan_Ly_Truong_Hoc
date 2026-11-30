import { expect, test } from '@playwright/test';
import { login } from './helpers';

test.describe('Học sinh xem thời khóa biểu và điểm', () => {
  test.beforeEach(async ({ page }) => {
    // Tài khoản đã đổi mật khẩu ở auth.spec.ts (chạy trước, cùng CSDL)
    await login(page, 'Học sinh', 'HS2025113', 'MatKhauMoi2026');
    await page.waitForURL(/\/hs/);
  });

  test('thời khóa biểu tuần có bảng và chuyển được sang lịch tháng', async ({ page }) => {
    await page.goto('/hs/thoi-khoa-bieu');
    await expect(page.getByRole('heading', { name: /Thời khóa biểu/ })).toBeVisible();
    await expect(page.getByRole('table').first()).toBeVisible();
    await page.getByRole('radio', { name: 'Tháng' }).click();
    await expect(page).toHaveURL(/xem=thang/);
  });

  test('kết quả học tập hiện điểm trung bình và bảng điểm', async ({ page }) => {
    await page.goto('/hs/ket-qua');
    await expect(page.getByRole('heading', { name: 'Kết quả học tập' })).toBeVisible();
    await expect(page.getByText('Điểm TB các môn')).toBeVisible();
    await expect(page.getByText('Bảng điểm chi tiết').first()).toBeVisible();
  });
});
