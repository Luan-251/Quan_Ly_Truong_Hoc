import { cn } from '@/lib/cn';

interface SegmentedProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
  fullWidth?: boolean;
}

/** Nhóm nút chọn 1 trong nhiều (VD: Học sinh / Giáo viên / Quản trị, Tuần / Tháng). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
  fullWidth,
}: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        'inline-flex flex-wrap gap-0.5 rounded-[7px] border border-line bg-card p-[3px]',
        fullWidth && 'flex w-full',
        className,
      )}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              'rounded-[5px] px-3 py-1.5 text-[13px] font-semibold transition',
              fullWidth && 'flex-1',
              on ? 'bg-pri-btn text-white' : 'text-mut hover:text-txt',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
