import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Icon, type IconName } from './Icon';

export type Tone = 'pri' | 'green' | 'amber' | 'red' | 'purple' | 'cyan' | 'mut';

/** Thẻ số liệu: biểu tượng màu + nhãn + giá trị lớn. */
export function StatCard({
  icon,
  label,
  value,
  tone = 'pri',
  valueClassName,
  sub,
}: {
  icon: IconName;
  label: ReactNode;
  value: ReactNode;
  tone?: Tone;
  valueClassName?: string;
  /** Dòng phụ nhỏ dưới giá trị */
  sub?: ReactNode;
}) {
  return (
    <section className="flex min-w-0 items-center gap-2.5 rounded-[10px] border border-line bg-card px-3 py-3 sm:gap-3.5 sm:px-5 sm:py-4">
      <span
        className="grid h-9 w-9 flex-none sm:h-11 sm:w-11 place-items-center rounded-[10px]"
        style={{
          color: `var(--${tone})`,
          background: `color-mix(in srgb, var(--${tone}) 15%, transparent)`,
        }}
      >
        <Icon name={icon} size={22} />
      </span>
      <div className="min-w-0">
        <div className="text-xs text-mut">{label}</div>
        <div
          className={cn('num text-[22px] font-bold sm:text-[26px] leading-tight', valueClassName)}
        >
          {value}
        </div>
        {sub && <div className="text-xs text-mut">{sub}</div>}
      </div>
    </section>
  );
}

/** Cặp nhãn – giá trị trên một dòng: "Lớp: 11A3" */
export function KeyValue({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="text-mut">
      {label}: <b className="font-semibold text-txt">{value}</b>
    </div>
  );
}
