import type { ReactNode } from 'react';

/** Tiêu đề trang: dòng breadcrumb nhỏ + tiêu đề lớn + nút hành động bên phải. */
export function PageHeader({
  crumb,
  title,
  actions,
}: {
  crumb?: string;
  title: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end gap-2.5">
      <div className="min-w-[240px] flex-1">
        {crumb && <div className="text-xs text-mut">{crumb}</div>}
        <h1 className="m-0 mt-0.5 text-2xl font-semibold leading-tight">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
