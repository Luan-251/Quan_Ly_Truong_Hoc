import { MENUS, ROLE_LABELS } from '@school/shared';
import { Link } from 'react-router-dom';
import { Avatar, Badge, Card, Icon, PageHeader } from '@/components/ui';
import { useCurrentUser } from '@/features/auth/store';
import { crumbOf, menuPath, PHASE_OF_ROLE } from '@/app/menu';
import { StudentHomePage } from './StudentHomePage';
import { TeacherHomePage } from './TeacherHomePage';

/**
 * Trang chủ tạm thời (GĐ1): thông tin tài khoản + ô lối tắt tới các chức năng.
 * Nội dung thật (biểu đồ, số tiết trong tuần, ...) sẽ làm ở GĐ2–GĐ4.
 */
export function HomePage() {
  const user = useCurrentUser();
  if (!user) return null;
  if (user.role === 'STUDENT') return <StudentHomePage />;
  if (user.role === 'TEACHER') return <TeacherHomePage />;
  const shortcuts = MENUS[user.role].flatMap((g) => g.items).filter((i) => i.key !== 'home');
  const title = user.role === 'ADMIN' ? 'Bảng điều khiển' : 'Trang chủ';

  return (
    <>
      <PageHeader
        crumb={crumbOf(user.role, 'home')}
        title={title}
        actions={<Badge color="pri">Năm học 2026 – 2027 · HK1</Badge>}
      />
      <Card title="Thông tin tài khoản">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={user.fullName} color={user.avatarColor} size={56} />
          <div className="min-w-0 flex-1">
            <div className="text-lg font-semibold">{user.fullName}</div>
            <div className="text-[13px] text-mut">{user.subtitle}</div>
          </div>
          <div className="text-[13px] text-mut">
            {ROLE_LABELS[user.role]}: <b className="text-txt">{user.username}</b>
          </div>
        </div>
      </Card>
      <Card
        title="Lối tắt"
        actions={
          <span className="text-xs text-mut">
            Chức năng chi tiết: Giai đoạn {PHASE_OF_ROLE[user.role]}
          </span>
        }
      >
        <div
          className="grid gap-3.5"
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(118px, 1fr))' }}
        >
          {shortcuts.map((it) => (
            <Link
              key={it.key}
              to={menuPath(user.role, it.key)}
              className="flex flex-col items-center gap-3 rounded-lg border border-transparent bg-card2 px-2.5 pb-[18px] pt-[22px] text-center text-[13px] text-txt no-underline hover:border-line2"
            >
              <span className="text-pri">
                <Icon name={it.icon} size={26} />
              </span>
              {it.label}
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}
