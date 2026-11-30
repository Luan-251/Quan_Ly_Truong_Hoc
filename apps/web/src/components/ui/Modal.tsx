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

  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Chỉ chạy khi mở/đóng (không giành lại focus mỗi lần cha render lại)
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const focusables = () =>
      Array.from(
        ref.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return closeRef.current();
      if (e.key !== 'Tab') return;
      // Giữ focus trong hộp thoại
      const els = focusables();
      if (els.length === 0) return;
      const first = els[0]!;
      const last = els[els.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const first = ref.current?.querySelector<HTMLElement>(
      'input, select, textarea, button:not([data-close])',
    );
    (first ?? ref.current)?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      opener?.focus?.(); // trả focus về nút đã mở hộp thoại
    };
  }, [open]);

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
        tabIndex={-1}
        className={cn(
          'flex max-h-[88dvh] w-full flex-col gap-4 overflow-hidden rounded-xl border border-line2 bg-card p-5',
          wide ? 'max-w-[760px]' : 'max-w-[560px]',
        )}
      >
        <div className="flex shrink-0 items-center gap-2.5">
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
        {/* Thân hộp thoại tự cuộn; tiêu đề và nút ở chân đứng yên */}
        <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1">
          {children}
        </div>
        {footer && <div className="flex shrink-0 flex-wrap justify-end gap-2.5">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
