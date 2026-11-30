import { expect, test } from '@playwright/test';
import { completeFirstPasswordChange, login } from './helpers';

test.describe('Đăng nhập & đổi mật khẩu', () => {
  test('sai mật khẩu → báo lỗi, vẫn ở trang đăng nhập', async ({ page }) => {
    await login(page, 'Học sinh', 'HS2025113', 'sai-mat-khau-1');
    await expect(page).toHaveURL(/dang-nhap/);
    await expect(page.getByRole('alert').first()).toBeVisible();
  });

  test('chưa đăng nhập vào /hs → chuyển về trang đăng nhập', async ({ page }) => {
    await page.goto('/hs/ket-qua');
    await expect(page).toHaveURL(/dang-nhap/);
  });

  test('học sinh đăng nhập lần đầu phải đổi mật khẩu, sau đó đăng nhập bằng mật khẩu mới', async ({
    page,
  }) => {
    const newPassword = 'MatKhauMoi2026';
    await login(page, 'Học sinh', 'HS2025113');
    await completeFirstPasswordChange(page, newPassword);
    await expect(page).toHaveURL(/\/hs\/?$/);

    // đăng xuất rồi đăng nhập lại bằng mật khẩu mới
    await page
      .getByRole('button', { name: /Nguyễn Minh Anh|Tài khoản/ })
      .first()
      .click();
    await page.getByRole('menuitem', { name: /Đăng xuất/ }).click();
    await expect(page).toHaveURL(/dang-nhap/);
    await login(page, 'Học sinh', 'HS2025113', newPassword);
    await expect(page).toHaveURL(/\/hs\/?$/);
  });

  test('học sinh không vào được khu vực quản trị', async ({ page }) => {
    await login(page, 'Học sinh', 'HS2025113', 'MatKhauMoi2026');
    await page.waitForURL(/\/hs/);
    await page.goto('/qt');
    await expect(page).toHaveURL(/\/hs\/?$/);
  });
});
