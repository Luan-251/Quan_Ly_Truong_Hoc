import type { AuthUser } from '@school/shared';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar, Icon, ThemeSwitch } from '@/components/ui';
import { ChangePasswordModal } from '@/features/auth/components/ChangePasswordModal';
import { useLogout } from '@/features/auth/hooks';
import { useMenuBadges } from '../badges';
import { menuPath, searchMenu } from '../menu';

interface TopbarProps {
  user: AuthUser;
  onToggleMenu: () => void;
}

/** Thanh trên cùng: nút menu, logo, tìm chức năng, nút gạt Tối|Sáng, lối tắt và menu tài khoản. */
export function Topbar({ user, onToggleMenu }: TopbarProps) {
  const role = user.role;
  const navigate = useNavigate();
  const logout = useLogout();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [q, setQ] = useState('');
  const results = searchMenu(role, q);
  const meRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Bấm ra ngoài → đóng menu tài khoản / kết quả tìm kiếm
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!meRef.current?.contains(e.target as Node)) setMenuOpen(false);
      if (!searchRef.current?.contains(e.target as Node)) setQ('');
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setQ('');
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const go = (key: string) => {
    setQ('');
    navigate(menuPath(role, key));
  };
  const badges = useMenuBadges(role);
  const newsKey = role === 'ADMIN' ? 'thong-bao' : 'tin-tuc';
  const bellKey = role === 'STUDENT' ? 'nhac-nho' : 'gui-nhac-nho';

  return (
    <header className="sticky top-0 z-40 flex h-[60px] items-center gap-3 border-b border-line bg-top px-3 sm:gap-5 sm:px-5">
      <button
        type="button"
        onClick={onToggleMenu}
        aria-label="Thu gọn / mở menu"
        className="grid h-[38px] w-[38px] flex-none place-items-center rounded-lg border border-line text-mut hover:text-txt"
      >
        <Icon name="grid" size={20} />
      </button>

      <Link to={menuPath(role, 'home')} className="flex items-center gap-2.5 text-txt no-underline">
        <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-pri-btn text-white">
          <Icon name="school" size={20} />
        </span>
        <span className="hidden sm:block">
          <b className="block text-[15px] leading-tight">THPT Sao Mai</b>
          <small className="text-[11px] text-mut">Cổng thông tin học đường</small>
        </span>
      </Link>

      {/* Tìm chức năng (ẩn trên màn hình nhỏ) */}
      <div ref={searchRef} className="relative hidden max-w-[360px] flex-1 nav:block">
        <div className="flex items-center gap-2 rounded-full border border-line2 focus-within:border-pri focus-within:ring-1 focus-within:ring-pri px-3.5 py-[7px] text-mut">
          <Icon name="search" size={16} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && results[0] && go(results[0].item.key)}
            placeholder="Tìm trang, chức năng..."
            aria-label="Tìm kiếm chức năng"
            className="min-w-0 flex-1 border-0 bg-transparent text-txt outline-none"
          />
        </div>
        {q.trim() && (
          <div className="absolute left-0 right-0 top-11 z-50 rounded-[10px] border border-line2 bg-card2 p-1.5 shadow-[var(--shadow)]">
            {results.length ? (
              results.map(({ group, item }) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => go(item.key)}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-txt hover:bg-hov"
                >
                  <Icon name={item.icon} size={16} />
                  <span className="flex-1">{item.label}</span>
                  <span className="text-xs text-dim">
                    {group && group.charAt(0) + group.slice(1).toLowerCase()}
                  </span>
                </button>
              ))
            ) : (
              <div className="p-2.5 text-xs text-mut">Không tìm thấy chức năng phù hợp.</div>
            )}
          </div>
        )}
      </div>

      <div className="flex-1" />
      <ThemeSwitch />

      <div className="hidden items-center gap-1 md:flex">
        <TopLink icon="home" label="Trang chủ" onClick={() => go('home')} />
        <TopLink icon="news" label="Tin tức" onClick={() => go(newsKey)} />
        {role !== 'ADMIN' && (
          <TopLink
            icon="bell"
            label="Nhắc nhở"
            count={role === 'STUDENT' ? badges['nhac-nho'] : 0}
            onClick={() => go(bellKey)}
          />
        )}
      </div>

      {/* Menu tài khoản */}
      <div ref={meRef} className="relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-2.5 rounded-md p-1 text-left"
        >
          <Avatar name={user.fullName} color={user.avatarColor} size={34} />
          <span className="hidden nav:block">
            <b className="block text-sm leading-tight">{user.fullName}</b>
            <small className="text-[11px] text-mut">{user.subtitle}</small>
          </span>
          <Icon name="down" size={14} className="text-mut" />
        </button>
        {menuOpen && (
          <div
            role="menu"
            className="fixed right-2 top-[60px] z-50 w-60 rounded-[10px] border border-line2 bg-card2 p-1.5 shadow-[var(--shadow)] sm:absolute sm:right-0 sm:top-[52px]"
          >
            <div className="border-b border-line px-2.5 pb-2 pt-1 nav:hidden">
              <b className="block text-sm">{user.fullName}</b>
              <small className="text-[11px] text-mut">{user.subtitle}</small>
            </div>
            {role === 'ADMIN' ? (
              <MenuButton icon="settings" label="Cấu hình" onClick={() => go('cau-hinh')} />
            ) : (
              <MenuButton icon="user" label="Hồ sơ cá nhân" onClick={() => go('ho-so')} />
            )}
            <MenuButton
              icon="key"
              label="Đổi mật khẩu"
              onClick={() => {
                setMenuOpen(false);
                setPwOpen(true);
              }}
            />
            <hr className="my-1.5 border-0 border-t border-line" />
            <MenuButton icon="logout" label="Đăng xuất" onClick={() => void logout()} />
          </div>
        )}
      </div>
      <ChangePasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
    </header>
  );
}

function TopLink({
  icon,
  label,
  onClick,
  count = 0,
}: {
  icon: 'home' | 'news' | 'bell';
  label: string;
  onClick: () => void;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={count ? `${label} (${count} chưa xem)` : label}
      className="relative flex items-center gap-1.5 rounded-md p-1.5 text-[13px] text-mut hover:text-txt"
    >
      <Icon name={icon} size={16} />
      {count > 0 && (
        <span className="absolute left-3.5 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-red px-1 text-[10px] font-bold text-white">
          {count}
        </span>
      )}
      <span className="hidden lg:inline">{label}</span>
    </button>
  );
}

function MenuButton({
  icon,
  label,
  onClick,
}: {
  icon: 'user' | 'settings' | 'key' | 'logout';
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-[9px] text-left text-[13px] text-txt hover:bg-hov"
    >
      <Icon name={icon} size={16} />
      {label}
    </button>
  );
}
