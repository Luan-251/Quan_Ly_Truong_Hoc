import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  /** Nút / nội dung phụ bên phải tiêu đề */
  actions?: ReactNode;
}

/** Khung thẻ nội dung: viền mảnh, tiêu đề có đường kẻ dưới (giống bản mẫu). */
export function Card({ title, actions, className, children, ...rest }: CardProps) {
  return (
    <section
      className={cn('min-w-0 rounded-[10px] border border-line bg-card px-5 pb-5 pt-4', className)}
      {...rest}
    >
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center gap-2.5 border-b border-line pb-3">
          {title && <h2 className="m-0 min-w-[140px] flex-1 text-[17px] font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
