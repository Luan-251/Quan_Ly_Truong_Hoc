import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

function Demo({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Mở</button>
      <Modal
        open={open}
        title="Hộp thoại"
        onClose={() => {
          onClose();
          setOpen(false);
        }}
      >
        <input aria-label="Ô nhập" />
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('focus vào ô nhập, giữ Tab trong hộp thoại, Esc đóng và trả focus', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Demo onClose={onClose} />);
    const opener = screen.getByRole('button', { name: 'Mở' });
    await user.click(opener);
    expect(screen.getByLabelText('Ô nhập')).toHaveFocus();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(opener).toHaveFocus();
  });
});
