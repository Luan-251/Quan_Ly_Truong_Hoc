import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/render';
import { Sidebar } from './Sidebar';

describe('Sidebar', () => {
  it('shows the student menu with the active page highlighted', () => {
    renderWithProviders(<Sidebar role="STUDENT" open onNavigate={() => undefined} />, {
      route: '/hs/thoi-khoa-bieu',
    });
    expect(screen.getByText('HỌC TẬP')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Thời khóa biểu' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.queryByRole('link', { name: 'Nhập điểm' })).not.toBeInTheDocument();
  });

  it('shows admin-only items for admins', () => {
    renderWithProviders(<Sidebar role="ADMIN" open onNavigate={() => undefined} />, {
      route: '/qt',
    });
    expect(screen.getByRole('link', { name: 'Bảng điều khiển' })).toHaveAttribute('href', '/qt');
    expect(screen.getByRole('link', { name: 'Nhật ký hoạt động' })).toHaveAttribute(
      'href',
      '/qt/nhat-ky',
    );
  });
});
