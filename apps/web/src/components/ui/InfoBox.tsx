import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Icon, type IconName } from './Icon';

type Tone = 'pri' | 'amber' | 'red' | 'green' | 'cyan' | 'purple' | 'dim';

/** Hộp thông tin nền nhạt có biểu tượng (giống `.info` trong bản mẫu). */
export function InfoBox({
  tone = 'pri',
  icon = 'alert',
  children,
  className,
}: {
  tone?: Tone;
  icon?: IconName;
  children: ReactNode;
  className?: string;
}) {
  const c = `var(--${tone})`;
  return (
    <div
      className={cn('flex items-start gap-2.5 rounded-lg px-3.5 py-3 text-xs text-txt', className)}
      style={{ background: `color-mix(in srgb, ${c} 10%, transparent)` }}
    >
      <span className="mt-px flex-none" style={{ color: c }}>
        <Icon name={icon} size={16} />
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Ghi chú có vạch màu bên trái (giống `.note`). */
export function Note({
  color = 'var(--pri)',
  children,
  className,
}: {
  color?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn('rounded-lg border-l-[3px] bg-card2 px-3.5 py-3', className)}
      style={{ borderLeftColor: color }}
    >
      {children}
    </div>
  );
}
