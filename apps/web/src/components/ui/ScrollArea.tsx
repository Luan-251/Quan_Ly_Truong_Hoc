import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Máy tính / tablet (≥ 768px): chiếm phần chiều cao còn lại của khung cha (flex column) và tự cuộn bên trong.
   * Điện thoại: không chiếm chiều cao cố định — cuộn cả trang như bình thường.
   */
  fill?: boolean;
}

/**
 * Vùng cuộn dùng chung. Dùng trong khung `Card fill` / `PageFrame`:
 *   <Card fill title="..."><ScrollArea fill>...danh sách dài...</ScrollArea></Card>
 * Muốn giới hạn chiều cao một danh sách trong thẻ không "fill" thì truyền `className="md:max-h-72"`.
 */
export function ScrollArea({ fill, className, ...rest }: ScrollAreaProps) {
  return <div className={cn('min-h-0 overflow-auto', fill && 'md:flex-1', className)} {...rest} />;
}

/**
 * Lưới hai cột (danh sách + chi tiết) chiếm hết chiều cao còn lại của trang ở ≥ 768px:
 * mỗi ô lưới có chiều cao cố định, thẻ bên trong (Card fill) tự cuộn nội dung.
 * Ghép thêm số cột theo trang, VD: cn(FILL_GRID, 'min-[1100px]:grid-cols-[minmax(0,1fr)_400px]').
 */
export const FILL_GRID =
  'grid grid-cols-1 gap-5 md:min-h-0 md:flex-1 md:grid-rows-[minmax(0,1fr)] md:auto-rows-[minmax(0,1fr)]';
