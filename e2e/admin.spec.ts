import { expect, test } from '@playwright/test';
import { completeFirstPasswordChange, login } from './helpers';

test.describe('Quản trị điều chỉnh lịch theo ngày', () => {
  test('Chủ nhật bị từ chối; ngày học hợp lệ → xem trước → áp dụng → xóa để khôi phục', async ({
    page,
  }) => {
    page.on('dialog', (d) => void d.accept());
    await login(page, 'Quản trị', 'admin.phuc');
    await completeFirstPasswordChange(page, 'QuanTri2026x');
    await expect(page).toHaveURL(/\/qt\/?$/);

    await page.goto('/qt/nam-hoc');
    await page.getByRole('tab', { name: 'Điều chỉnh lịch theo ngày' }).click();

    // Chủ nhật 13/12/2026 → có lỗi, không áp dụng được
    const date = page.getByLabel('1. Ngày áp dụng');
    await date.fill('13/12/2026');
    await expect(page.getByText(/Chủ nhật/).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Áp dụng điều chỉnh' })).toBeDisabled();

    // Thứ Ba 15/12/2026
    await date.fill('15/12/2026');
    await page.getByLabel('Người phụ trách').fill('Thầy Phúc – kiểm thử e2e');
    await page.getByPlaceholder(/Trường làm điểm thi/).fill('Kiểm thử tự động e2e');
    const apply = page.getByRole('button', { name: 'Áp dụng điều chỉnh' });
    await expect(apply).toBeEnabled();
    await apply.click();

    // xuất hiện trong danh sách đã áp dụng
    const table = page.getByRole('table').last();
    await expect(table.getByText('Kiểm thử tự động e2e')).toBeVisible();

    // xóa → thời khóa biểu trở về như cũ
    await table.getByRole('button', { name: 'Xóa' }).first().click();
    await expect(table.getByText('Kiểm thử tự động e2e')).toBeHidden();
  });
});
