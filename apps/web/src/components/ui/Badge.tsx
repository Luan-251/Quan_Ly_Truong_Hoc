import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeColor = 'pri' | 'green' | 'amber' | 'red' | 'purple' | 'cyan' | 'mut';

const COLORS: Record<BadgeColor, string> = {
  pri: 'text-pri',
  green: 'text-green',
  amber: 'text-amber',
  red: 'text-red',
  purple: 'text-purple',
  cyan: 'text-cyan',
  mut: 'text-mut',
};

/** Nhãn nhỏ bo tròn, nền nhạt cùng màu chữ. */
export function Badge({
  color = 'pri',
  children,
  className,
}: {
  color?: BadgeColor;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium',
        COLORS[color],
        className,
      )}
      style={{ background: 'color-mix(in srgb, currentColor 16%, transparent)' }}
    >
      {children}
    </span>
  );
}
