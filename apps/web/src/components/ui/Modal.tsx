import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { Icon } from './Icon';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Các nút ở chân hộp thoại */
  footer?: ReactNode;
  wide?: boolean;
}

/**
 * Hộp thoại: đóng bằng phím Esc, nút X hoặc bấm ra ngoài.
 * Tự focus vào ô nhập đầu tiên khi mở (hỗ trợ bàn phím / trình đọc màn hình).
 */
export function Modal({ open, title, onClose, children, footer, wide }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const first = ref.current?.querySelector<HTMLElement>(
      'input, select, textarea, button:not([data-close])',
    );
    first?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[90] grid place-items-center bg-black/65 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'flex max-h-[88vh] w-full flex-col gap-4 overflow-auto rounded-xl border border-line2 bg-card p-5',
          wide ? 'max-w-[760px]' : 'max-w-[560px]',
        )}
      >
        <div className="flex items-center gap-2.5">
          <h3 className="m-0 flex-1 text-lg font-semibold">{title}</h3>
          <button
            type="button"
            data-close
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-md border border-line2 p-1.5 text-mut hover:bg-hov hover:text-txt"
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        {children}
        {footer && <div className="flex flex-wrap justify-end gap-2.5">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
