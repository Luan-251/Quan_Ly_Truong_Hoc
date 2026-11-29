import { MENUS, type Role } from '@school/shared';
import { NavLink } from 'react-router-dom';
import { Icon } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useMenuBadges } from '../badges';
import { menuPath } from '../menu';

interface SidebarProps {
  role: Role;
  open: boolean;
  /** Gọi khi bấm một mục (trên điện thoại sẽ đóng menu trượt) */
  onNavigate: () => void;
}

/**
 * Sidebar theo vai trò.
 * - Máy tính (≥1000px): cột cố định bên trái, nút ☰ để thu gọn.
 * - Điện thoại / máy tính bảng: menu trượt từ trái, có lớp phủ tối phía sau.
 */
export function Sidebar({ role, open, onNavigate }: SidebarProps) {
  const badges = useMenuBadges(role);
  return (
    <>
      {/* Lớp phủ khi mở menu trên màn hình nhỏ */}
      {open && (
        <div
          className="fixed inset-0 top-[60px] z-[34] bg-black/50 nav:hidden"
          onClick={onNavigate}
          aria-hidden="true"
        />
      )}
      <nav
        aria-label="Menu chính"
        className={cn(
          'w-[248px] flex-none overflow-auto border-r border-line bg-top pb-6 pt-2.5',
          'fixed left-0 top-[60px] z-[35] h-[calc(100dvh-60px)] transition-transform',
          'nav:sticky nav:shadow-none nav:transition-none',
          // Chỉ đổ bóng khi menu trượt đang mở (tránh vệt bóng ở mép trái khi đóng)
          open ? 'translate-x-0 shadow-[8px_0_24px_#0008]' : '-translate-x-full nav:hidden',
        )}
      >
        {MENUS[role].map((g, gi) => (
          <div key={gi}>
            {g.title ? (
              <div className="px-5 pb-1.5 pt-3.5 text-[11px] font-semibold tracking-wider text-dim">
                {g.title}
              </div>
            ) : (
              <div className="h-1.5" />
            )}
            {g.items.map((it) => (
              <NavLink
                key={it.key}
                to={menuPath(role, it.key)}
                end={it.key === 'home'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 border-l-[3px] px-5 py-[9px] text-[13px] no-underline hover:bg-hov',
                    isActive
                      ? 'border-pri font-semibold text-txt [&_svg]:text-pri'
                      : 'border-transparent text-[color:var(--side-link)] [&_svg]:text-mut',
                  )
                }
                style={({ isActive }) =>
                  isActive
                    ? { background: 'color-mix(in srgb, var(--pri) 14%, transparent)' }
                    : undefined
                }
              >
                <Icon name={it.icon} size={18} />
                <span>{it.label}</span>
                {(badges[it.key] ?? 0) > 0 && (
                  <span
                    className="ml-auto rounded-lg bg-red px-1.5 text-[10px] font-bold text-white"
                    aria-label={`${badges[it.key]} chưa xem`}
                  >
                    {badges[it.key]}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
    </>
  );
}
