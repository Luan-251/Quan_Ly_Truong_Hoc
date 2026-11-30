import { expect, test } from '@playwright/test';
import { completeFirstPasswordChange, login } from './helpers';

test.describe('Giáo viên nhập điểm', () => {
  test('đổi mật khẩu lần đầu → nhập điểm, lưu nháp, tải lại vẫn còn, nộp & khóa', async ({
    page,
  }) => {
    await login(page, 'Giáo viên', 'GV0412');
    await completeFirstPasswordChange(page, 'GiaoVien2026');
    await expect(page).toHaveURL(/\/gv\/?$/);

    await page.goto('/gv/nhap-diem');
    await page.getByLabel('Lớp', { exact: true }).selectOption({ label: 'Lớp 11A3 · Hóa học' });
    const firstCell = page.locator('input[aria-label$="– TX1"]').first();
    await expect(firstCell).toBeVisible();

    // giá trị ngoài thang 0–10 → báo không hợp lệ và không cho nộp
    await firstCell.fill('11');
    await expect(page.getByText('1 ô không hợp lệ')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nộp & khóa điểm' })).toBeDisabled();

    // nhập hợp lệ (dấu phẩy) → lưu nháp
    await firstCell.fill('8,5');
    await expect(page.getByText('Chưa lưu')).toBeVisible();
    await page.getByRole('button', { name: 'Lưu nháp' }).click();
    await expect(page.getByText('Chưa lưu')).toBeHidden();

    // tải lại trang: điểm vẫn còn
    await page.reload();
    await expect(page.locator('input[aria-label$="– TX1"]').first()).toHaveValue(/^8[.,]5$/);

    // nộp & khóa
    await page.getByRole('button', { name: 'Nộp & khóa điểm' }).click();
    await page.getByRole('button', { name: 'Xác nhận nộp' }).click();
    await expect(page.getByText(/đã được nộp và khóa/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lưu nháp' })).toHaveCount(0);
  });
});
