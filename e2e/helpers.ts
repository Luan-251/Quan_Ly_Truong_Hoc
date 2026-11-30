import { expect, type Page } from '@playwright/test';

export const SAMPLE_PASSWORD = 'saomai2026';

export type RoleLabel = 'Học sinh' | 'Giáo viên' | 'Quản trị';

/** Đăng nhập qua giao diện; trả về sau khi trang đăng nhập đã chuyển đi. */
export async function login(
  page: Page,
  role: RoleLabel,
  username: string,
  password = SAMPLE_PASSWORD,
) {
  await page.goto('/dang-nhap');
  await page.getByRole('radio', { name: role }).click();
  await page.locator('input[autocomplete=username]').fill(username);
  await page.locator('input[type=password]').first().fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

/** Đổi mật khẩu ở trang "Đổi mật khẩu lần đầu" (mật khẩu mới thỏa quy tắc: chữ + số). */
export async function completeFirstPasswordChange(page: Page, newPassword: string) {
  await expect(page).toHaveURL(/doi-mat-khau/);
  await page.getByLabel('Mật khẩu hiện tại').fill(SAMPLE_PASSWORD);
  await page.getByLabel(/^Mật khẩu mới/).fill(newPassword);
  await page.getByLabel('Nhập lại mật khẩu mới').fill(newPassword);
  await page
    .locator('form')
    .getByRole('button', { name: /Đổi|Lưu|Xác nhận/ })
    .click();
}
