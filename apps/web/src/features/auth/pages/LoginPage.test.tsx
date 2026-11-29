import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/render';
import { LoginPage } from './LoginPage';

describe('LoginPage', () => {
  it('changes the username label when switching role', async () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByLabelText('Mã học sinh')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Giáo viên' }));
    expect(screen.getByLabelText('Mã giáo viên')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Quản trị' }));
    expect(screen.getByLabelText('Tài khoản quản trị')).toBeInTheDocument();
  });

  it('shows validation errors for empty fields', async () => {
    renderWithProviders(<LoginPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(await screen.findByText('Vui lòng nhập mã đăng nhập')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng nhập mật khẩu')).toBeInTheDocument();
  });

  it('toggles password visibility', async () => {
    renderWithProviders(<LoginPage />);
    const pw = screen.getByLabelText('Mật khẩu');
    expect(pw).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
    expect(pw).toHaveAttribute('type', 'text');
  });
});
