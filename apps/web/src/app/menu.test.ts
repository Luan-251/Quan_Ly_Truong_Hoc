import { crumbOf, findMenuItem, menuPath, normalize, searchMenu } from './menu';

describe('menu helpers', () => {
  it('builds role-based paths', () => {
    expect(menuPath('STUDENT', 'home')).toBe('/hs');
    expect(menuPath('TEACHER', 'nhap-diem')).toBe('/gv/nhap-diem');
    expect(menuPath('ADMIN', 'nhat-ky')).toBe('/qt/nhat-ky');
  });

  it('builds breadcrumbs like the prototype', () => {
    expect(crumbOf('STUDENT', 'thoi-khoa-bieu')).toBe('Học sinh / Học tập / Thời khóa biểu');
    expect(crumbOf('STUDENT', 'home')).toBe('Học sinh / Trang chủ');
  });

  it('keeps menus separated by role', () => {
    expect(findMenuItem('STUDENT', 'nhap-diem')).toBeNull();
    expect(findMenuItem('TEACHER', 'nhap-diem')?.item.label).toBe('Nhập điểm');
    expect(findMenuItem('ADMIN', 'tai-khoan')?.item.label).toBe('Tài khoản & phân quyền');
  });

  it('searches without Vietnamese accents', () => {
    expect(normalize('Thời khóa biểu Đ')).toBe('thoi khoa bieu d');
    expect(searchMenu('STUDENT', 'thoi khoa').map((r) => r.item.key)).toEqual(['thoi-khoa-bieu']);
    expect(searchMenu('STUDENT', '')).toEqual([]);
  });
});
