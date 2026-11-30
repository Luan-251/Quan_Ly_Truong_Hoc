import { expect, test, type Page } from '@playwright/test';
import { SAMPLE_PASSWORD, completeFirstPasswordChange, type RoleLabel } from './helpers';

/**
 * Khung trang cố định: ở ≥ 768px trang KHÔNG cuộn (chỉ danh sách bên trong cuộn), mọi khổ không tràn ngang.
 * Quét mọi trang của 3 vai trò.
 */
const ROLES: {
  role: RoleLabel;
  user: string;
  prefix: string;
  newPassword: string;
  pages: string[];
}[] = [
  {
    role: 'Học sinh',
    user: 'HS2025113',
    prefix: 'hs',
    newPassword: 'MatKhauMoi2026',
    pages: [
      '',
      'thoi-khoa-bieu',
      'ket-qua',
      'lich-thi',
      'chuyen-can',
      'ho-so',
      'hoc-phi',
      'so-lien-lac',
      'nhac-nho',
      'khao-sat',
      'tin-tuc',
    ],
  },
  {
    role: 'Giáo viên',
    user: 'GV0412',
    prefix: 'gv',
    newPassword: 'GiaoVien2026',
    pages: [
      '',
      'lich-day',
      'nhap-diem',
      'diem-danh',
      'lop-chu-nhiem',
      'lich-coi-thi',
      'gui-nhac-nho',
      'ho-so',
      'so-lien-lac',
      'khao-sat',
      'tin-tuc',
    ],
  },
  {
    role: 'Quản trị',
    user: 'admin.phuc',
    prefix: 'qt',
    newPassword: 'QuanTri2026x',
    pages: [
      '',
      'hoc-sinh',
      'giao-vien',
      'lop-mon',
      'thoi-khoa-bieu',
      'nam-hoc',
      'lich-thi',
      'thong-bao',
      'tai-khoan',
      'nhat-ky',
      'cau-hinh',
    ],
  },
];

const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080, fixedFrame: true },
  { name: '1366x768', width: 1366, height: 768, fixedFrame: true },
  { name: '768x1024', width: 768, height: 1024, fixedFrame: true },
  { name: '390x844', width: 390, height: 844, fixedFrame: false },
];

/** Đăng nhập bằng mật khẩu mẫu hoặc mật khẩu đã đổi ở các spec trước; đổi mật khẩu lần đầu nếu bị yêu cầu. */
async function loginAny(page: Page, r: (typeof ROLES)[number]) {
  for (const password of [SAMPLE_PASSWORD, r.newPassword]) {
    await page.goto('/dang-nhap');
    await page.getByRole('radio', { name: r.role }).click();
    await page.locator('input[autocomplete=username]').fill(r.user);
    await page.locator('input[type=password]').first().fill(password);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await page.waitForURL(/\/(hs|gv|qt)|doi-mat-khau|dang-nhap/);
    await page.waitForTimeout(600);
    if (/doi-mat-khau/.test(page.url())) {
      await completeFirstPasswordChange(page, r.newPassword);
      await page.waitForURL(new RegExp(`/${r.prefix}`));
      return;
    }
    if (page.url().includes(`/${r.prefix}`)) return;
  }
  throw new Error(`Không đăng nhập được ${r.user}`);
}

for (const r of ROLES) {
  test.describe(`Khung trang cố định — ${r.role}`, () => {
    test(`quét ${r.pages.length} trang × ${VIEWPORTS.length} khổ`, async ({ page }) => {
      test.setTimeout(240_000);
      await loginAny(page, r);
      const problems: string[] = [];
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        for (const pg of r.pages) {
          const url = `/${r.prefix}/${pg}`;
          await page.goto(url);
          await page.waitForLoadState('networkidle');
          const m = await page.evaluate(() => {
            const el = document.scrollingElement as HTMLElement;
            return {
              docH: el.scrollHeight,
              winH: window.innerHeight,
              docW: el.scrollWidth,
              winW: window.innerWidth,
              building: /đang xây dựng/i.test(document.body.innerText),
            };
          });
          if (m.building) problems.push(`${vp.name} ${url}: trang "đang xây dựng"`);
          if (m.docW > m.winW) problems.push(`${vp.name} ${url}: tràn ngang ${m.docW - m.winW}px`);
          if (vp.fixedFrame && m.docH > m.winH)
            problems.push(`${vp.name} ${url}: trang cuộn (${m.docH} > ${m.winH})`);
        }
      }
      expect(problems, problems.join('\n')).toEqual([]);
    });
  });
}
