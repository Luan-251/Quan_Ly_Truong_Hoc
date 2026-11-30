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
    <div className="min-h-full">
      <Topbar user={user} onToggleMenu={() => setSideOpen((v) => !v)} />
      <div className="flex min-h-[calc(100dvh-60px)]">
        <Sidebar
          role={user.role}
          open={sideOpen}
          onNavigate={() => !isDesktop() && setSideOpen(false)}
        />
        <main className="min-w-0 flex-1 px-4 pb-14 pt-5 nav:px-8 nav:pb-16 nav:pt-6">
          <div className="mx-auto flex max-w-page flex-col gap-5">
            <Suspense fallback={<p className="text-muted py-10 text-center text-sm">Đang tải…</p>}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
