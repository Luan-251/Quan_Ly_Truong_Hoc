import { cn } from '@/lib/cn';
import { useThemeStore, type Theme } from '@/lib/theme';
import { Icon } from './Icon';

const OPTIONS: { value: Theme; icon: 'moon' | 'sun'; label: string }[] = [
  { value: 'dark', icon: 'moon', label: 'Tối' },
  { value: 'light', icon: 'sun', label: 'Sáng' },
];

/** Nút gạt Tối | Sáng trên thanh trên cùng. Lựa chọn được lưu lại (localStorage). */
export function ThemeSwitch() {
  const { theme, setTheme } = useThemeStore();
  return (
    <div
      role="group"
      aria-label="Chế độ nền"
      className="flex gap-0.5 rounded-full border border-line2 bg-card p-0.5"
    >
      {OPTIONS.map((o) => {
        const on = theme === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            aria-label={`Nền ${o.label}`}
            onClick={() => setTheme(o.value)}
            className={cn(
              'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium',
              on ? 'bg-pri-btn text-white' : 'text-mut hover:text-txt',
            )}
          >
            <Icon name={o.icon} size={14} />
            <span className="hidden sm:inline">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
