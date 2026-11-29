import type { ReactNode } from 'react';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Spinner } from './Spinner';

/** Trạng thái đang tải */
export function LoadingState({ label = 'Đang tải...' }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-12 text-mut">
      <Spinner size={28} />
      <span className="text-[13px]">{label}</span>
    </div>
  );
}

/** Trạng thái rỗng (không có dữ liệu) */
export function EmptyState({
  title,
  description,
  icon = 'inbox',
  action,
}: {
  title: string;
  description?: ReactNode;
  icon?: IconName;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
      <span className="mb-1 grid h-14 w-14 place-items-center rounded-2xl bg-card2 text-pri">
        <Icon name={icon} size={26} />
      </span>
      <div className="text-[15px] font-semibold">{title}</div>
      {description && <div className="max-w-md text-[13px] text-mut">{description}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Trạng thái lỗi, có nút thử lại */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center"
    >
      <span className="mb-1 grid h-14 w-14 place-items-center rounded-2xl bg-card2 text-red">
        <Icon name="alert" size={26} />
      </span>
      <div className="text-[15px] font-semibold">Không tải được dữ liệu</div>
      <div className="max-w-md text-[13px] text-mut">{message}</div>
      {onRetry && (
        <Button icon="refresh" onClick={onRetry} className="mt-2">
          Thử lại
        </Button>
      )}
    </div>
  );
}
