import {
  addDays,
  formatDateKey,
  isoDayOfWeek,
  monthRange,
  parseDmy,
  todayKey,
  type DateKey,
} from '@school/shared';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { maskDmy } from '@/lib/date-input';
import { Icon } from './Icon';

interface DatePickerProps {
  label?: ReactNode;
  /** Ngày đang chọn dạng "yyyy-mm-dd" ('' = chưa chọn) */
  value: DateKey | '';
  onChange: (value: DateKey | '') => void;
  error?: string;
  /** Các ngày được đánh dấu chấm đỏ (VD ngày nghỉ lễ) */
  marked?: (key: DateKey) => boolean;
  className?: string;
  id?: string;
  disabled?: boolean;
  /** Nhãn cho trình đọc màn hình khi không hiện label */
  ariaLabel?: string;
}

const WEEK = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

/**
 * Ô chọn ngày: vừa GÕ được (dd/mm/yyyy) vừa chọn từ bảng lịch.
 * Không dùng <input type="date"> để giao diện giống nhau trên mọi trình duyệt và app điện thoại.
 */
export function DatePicker({
  label,
  value,
  onChange,
  error,
  marked,
  className,
  id,
  disabled,
  ariaLabel,
}: DatePickerProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [text, setText] = useState(value ? formatDateKey(value) : '');
  const [open, setOpen] = useState(false);
  const [bad, setBad] = useState(false);
  const base = value || todayKey();
  const [view, setView] = useState({ y: Number(base.slice(0, 4)), m: Number(base.slice(5, 7)) });
  const wrap = useRef<HTMLDivElement>(null);

  // Đồng bộ khi giá trị thay đổi từ bên ngoài
  useEffect(() => {
    setText(value ? formatDateKey(value) : '');
    setBad(false);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const commit = (t: string) => {
    if (!t.trim()) {
      setBad(false);
      onChange('');
      return;
    }
    const key = parseDmy(t);
    setBad(!key);
    if (key) onChange(key);
  };

  const openPicker = () => {
    const k = value || todayKey();
    setView({ y: Number(k.slice(0, 4)), m: Number(k.slice(5, 7)) });
    setOpen((o) => !o);
  };
  const step = (k: number) =>
    setView(({ y, m }) => {
      const mm = m + k;
      return mm < 1 ? { y: y - 1, m: 12 } : mm > 12 ? { y: y + 1, m: 1 } : { y, m: mm };
    });

  const { from, to } = monthRange(view.y, view.m);
  const cells: (DateKey | null)[] = Array.from({ length: isoDayOfWeek(from) - 1 }, () => null);
  for (let k = from; k <= to; k = addDays(k, 1)) cells.push(k);
  const today = todayKey();
  const errText = error ?? (bad ? 'Ngày không hợp lệ (dd/mm/yyyy)' : undefined);

  return (
    <div ref={wrap} className={cn('field-label relative', className)}>
      {label && <label htmlFor={inputId}>{label}</label>}
      <div className="relative flex">
        <input
          id={inputId}
          inputMode="numeric"
          aria-label={ariaLabel}
          placeholder="dd/mm/yyyy"
          autoComplete="off"
          disabled={disabled}
          value={text}
          aria-invalid={!!errText}
          onChange={(e) => {
            const t = maskDmy(e.target.value);
            setText(t);
            if (t.length === 10) commit(t);
          }}
          onBlur={() => commit(text)}
          className={cn('input num pr-10', errText && 'input-error')}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={openPicker}
          aria-label="Chọn ngày từ lịch"
          aria-expanded={open}
          className="absolute right-1 top-1/2 grid -translate-y-1/2 place-items-center rounded p-1.5 text-mut hover:bg-hov hover:text-txt"
        >
          <Icon name="cal" size={16} />
        </button>
      </div>
      {errText && <span className="text-xs font-normal text-red">{errText}</span>}

      {open && (
        <div
          role="dialog"
          aria-label="Chọn ngày"
          className="absolute left-0 top-full z-[130] mt-1.5 w-[300px] max-w-[calc(100vw-32px)] rounded-xl border border-line2 bg-card2 p-3 text-txt shadow-[var(--shadow)]"
        >
          <div className="mb-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Tháng trước"
              className="rounded p-1.5 text-mut hover:bg-hov"
            >
              <Icon name="left" size={16} />
            </button>
            <div className="num flex-1 text-center text-[13px] font-semibold">
              Tháng {view.m}/{view.y}
            </div>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Tháng sau"
              className="rounded p-1.5 text-mut hover:bg-hov"
            >
              <Icon name="right" size={16} />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {WEEK.map((w) => (
              <div key={w} className="py-1 text-center text-[11px] text-dim">
                {w}
              </div>
            ))}
            {cells.map((k, i) =>
              k ? (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    onChange(k);
                    setText(formatDateKey(k));
                    setBad(false);
                    setOpen(false);
                  }}
                  aria-label={formatDateKey(k)}
                  aria-pressed={k === value}
                  className={cn(
                    'num relative h-[34px] rounded-[7px] text-[13px] hover:bg-hov',
                    isoDayOfWeek(k) === 7 && 'text-[#ff8a8d]',
                    k === today && 'shadow-[inset_0_0_0_1px_var(--pri)]',
                    k === value && 'bg-pri-btn text-white hover:bg-pri',
                  )}
                >
                  {Number(k.slice(8))}
                  {marked?.(k) && (
                    <span className="absolute bottom-1 left-1/2 h-[5px] w-[5px] -translate-x-1/2 rounded-full bg-red" />
                  )}
                </button>
              ) : (
                <span key={`x${i}`} />
              ),
            )}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
            <button
              type="button"
              className="text-[13px] font-medium text-pri"
              onClick={() => {
                onChange(today);
                setOpen(false);
              }}
            >
              Hôm nay
            </button>
            <button
              type="button"
              className="text-[13px] text-mut"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
            >
              Xóa
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
