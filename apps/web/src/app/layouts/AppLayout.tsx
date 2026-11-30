import { Suspense } from 'react';
import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useCurrentUser } from '@/features/auth/store';
import { useSyncMe } from '@/features/auth/hooks';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

const isDesktop = () =>
  typeof window !== 'undefined' && window.matchMedia('(min-width: 1000px)').matches;

/** Khung ứng dụng sau khi đăng nhập: thanh trên cùng + sidebar theo vai trò + nội dung trang. */
export function AppLayout() {
  const user = useCurrentUser();
  const [sideOpen, setSideOpen] = useState(isDesktop);
  const location = useLocation();
  useSyncMe();

  // Lên đầu trang mỗi khi chuyển trang
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (!user) return null; // RequireAuth đã chặn trước, dòng này chỉ để TypeScript yên tâm
  return (
    // ≥ 768px: khung cố định cao đúng bằng màn hình; chỉ các vùng bên trong tự cuộn
    <div className="min-h-full md:flex md:h-dvh md:flex-col md:overflow-hidden">
      <a
        href="#noi-dung"
        className="sr-only z-[100] rounded-md bg-pri-btn px-3 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Bỏ qua tới nội dung chính
      </a>
      <Topbar user={user} onToggleMenu={() => setSideOpen((v) => !v)} />
      <div className="flex min-h-[calc(100dvh-60px)] md:min-h-0 md:flex-1">
        <Sidebar
          role={user.role}
          open={sideOpen}
          onNavigate={() => !isDesktop() && setSideOpen(false)}
        />
        <main
          id="noi-dung"
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 pb-14 pt-5 outline-none md:min-h-0 md:overflow-y-auto md:pb-5 nav:px-8 nav:pb-6 nav:pt-6"
        >
          <div className="mx-auto flex max-w-page flex-col gap-5 md:h-full md:gap-4">
            <Suspense fallback={<p className="text-mut py-10 text-center text-sm">Đang tải…</p>}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
