import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useThemeStore } from '@/lib/theme';
import { ThemeSwitch } from './ThemeSwitch';

describe('ThemeSwitch', () => {
  beforeEach(() => useThemeStore.getState().setTheme('dark'));

  it('switches theme and saves the choice', async () => {
    render(<ThemeSwitch />);
    expect(screen.getByRole('button', { name: 'Nền Tối' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'Nền Sáng' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(JSON.parse(localStorage.getItem('saomai-ui') ?? '{}')).toEqual({ theme: 'light' });
    expect(screen.getByRole('button', { name: 'Nền Sáng' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
