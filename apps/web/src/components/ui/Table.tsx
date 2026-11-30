import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface Column<T> {
  key: string;
  header: ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
  render: (row: T, index: number) => ReactNode;
}

interface TableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  /** Bấm vào dòng (VD mở chi tiết) */
  onRowClick?: (row: T) => void;
  /** Dòng đang chọn */
  activeKey?: string | null;
  empty?: ReactNode;
  className?: string;
  /** Mô tả bảng cho trình đọc màn hình */
  caption?: string;
  /** Cột đầu (tên / mã) dính bên trái khi bảng cuộn ngang */
  stickyFirst?: boolean;
  /** Giới hạn chiều cao (VD 'max-h-72') cho bảng nằm trong thẻ không "fill"; bảng tự cuộn bên trong */
  maxHeight?: string;
}

const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' };

/** Bảng dữ liệu (giống bản mẫu): tiêu đề nền xám, kẻ dòng mảnh, cuộn ngang trên điện thoại. */
export function Table<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  activeKey,
  empty,
  className,
  caption,
  stickyFirst = true,
  maxHeight,
}: TableProps<T>) {
  return (
    /*
     * Bảng là vùng cuộn: tiêu đề dính trên cùng, cuộn ngang khi rộng.
     * Điện thoại: tối đa 70% chiều cao màn hình (để tiêu đề dính được). ≥ 768px: co theo thẻ cha (xem Card fill).
     */
    <div
      className={cn(
        'relative min-h-0 overflow-auto',
        maxHeight ?? 'max-h-[70dvh] md:max-h-none',
        className,
      )}
    >
      <table className="w-full border-collapse text-[13px]">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th
                key={c.key}
                scope="col"
                className={cn(
                  'sticky top-0 z-[2] whitespace-nowrap bg-card2 px-3 py-2.5 font-medium text-mut',
                  stickyFirst && i === 0 && 'left-0 z-[3]',
                  ALIGN[c.align ?? 'left'],
                  i === 0 && 'rounded-l-md',
                  i === columns.length - 1 && 'rounded-r-md',
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-6 text-center text-mut">
                {empty ?? 'Không có dữ liệu.'}
              </td>
            </tr>
          )}
          {rows.map((row, i) => {
            const k = rowKey(row, i);
            return (
              <tr
                key={k}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  onRowClick && 'cursor-pointer hover:[&>td]:bg-hov',
                  activeKey === k && '[&>td]:bg-[color-mix(in_srgb,var(--pri)_10%,transparent)]',
                )}
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={cn(
                      'border-b border-line px-3 py-2.5 align-middle',
                      stickyFirst && c === columns[0] && 'sticky left-0 z-[1] bg-card',
                      ALIGN[c.align ?? 'left'],
                      c.className,
                    )}
                  >
                    {c.render(row, i)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Dòng phụ nhỏ màu nhạt dưới nội dung ô */
export function Sub({ children }: { children: ReactNode }) {
  return <span className="block text-[11px] text-mut">{children}</span>;
}
