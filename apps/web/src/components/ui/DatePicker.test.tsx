import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { maskDmy } from '@/lib/date-input';
import { DatePicker } from './DatePicker';

function Harness({ initial = '' }: { initial?: string }) {
  const [v, setV] = useState(initial);
  return (
    <>
      <DatePicker label="Ngày nghỉ" value={v} onChange={setV} />
      <output data-testid="value">{v}</output>
    </>
  );
}

describe('DatePicker', () => {
  it('masks typed digits as dd/mm/yyyy', () => {
    expect(maskDmy('03122026')).toBe('03/12/2026');
    expect(maskDmy('0312')).toBe('03/12');
    expect(maskDmy('3/12/2026')).toBe('3/12/2026');
    expect(maskDmy('03/122')).toBe('03/12/2');
  });

  it('accepts a typed date', async () => {
    render(<Harness />);
    await userEvent.type(screen.getByLabelText('Ngày nghỉ'), '03122026');
    expect(screen.getByTestId('value')).toHaveTextContent('2026-12-03');
  });

  it('shows an error for an impossible date', async () => {
    render(<Harness />);
    const input = screen.getByLabelText('Ngày nghỉ');
    await userEvent.type(input, '31022026');
    expect(screen.getByText('Ngày không hợp lệ (dd/mm/yyyy)')).toBeInTheDocument();
  });

  it('picks a day from the calendar', async () => {
    render(<Harness initial="2026-12-01" />);
    await userEvent.click(screen.getByRole('button', { name: 'Chọn ngày từ lịch' }));
    await userEvent.click(screen.getByRole('button', { name: '15/12/2026' }));
    expect(screen.getByTestId('value')).toHaveTextContent('2026-12-15');
    expect(screen.getByLabelText('Ngày nghỉ')).toHaveValue('15/12/2026');
  });
});
