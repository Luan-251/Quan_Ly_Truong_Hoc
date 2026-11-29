import { create } from 'zustand';
import { Icon } from './Icon';

type ToastKind = 'success' | 'error' | 'warning';

interface ToastState {
  current: { id: number; message: string; kind: ToastKind } | null;
  show: (message: string, kind?: ToastKind) => void;
  hide: () => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;

export const useToastStore = create<ToastState>((set) => ({
  current: null,
  show: (message, kind = 'success') => {
    clearTimeout(timer);
    set({ current: { id: Date.now(), message, kind } });
    timer = setTimeout(() => set({ current: null }), 3000);
  },
  hide: () => set({ current: null }),
}));

/** Gọi ở bất kỳ đâu: toast('Đã lưu') hoặc toast('Lỗi...', 'error') */
export const toast = (message: string, kind?: ToastKind) =>
  useToastStore.getState().show(message, kind);

const STYLE: Record<ToastKind, { color: string; icon: 'check' | 'alert' }> = {
  success: { color: 'text-green', icon: 'check' },
  error: { color: 'text-red', icon: 'alert' },
  warning: { color: 'text-amber', icon: 'alert' },
};

/** Đặt 1 lần ở gốc ứng dụng (providers.tsx). */
export function Toaster() {
  const t = useToastStore((s) => s.current);
  if (!t) return null;
  const st = STYLE[t.kind];
  return (
    <div
      key={t.id}
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-[100] flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-2 rounded-lg border border-line2 px-4 py-2.5 text-[13px] shadow-[var(--shadow)]"
      style={{ background: 'var(--toastbg)' }}
    >
      <span className={st.color}>
        <Icon name={st.icon} size={16} />
      </span>
      {t.message}
    </div>
  );
}
