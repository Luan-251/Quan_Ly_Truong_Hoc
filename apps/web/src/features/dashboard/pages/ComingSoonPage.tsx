import type { Role } from '@school/shared';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { crumbOf, findMenuItem, menuPath, PHASE_OF_ROLE } from '@/app/menu';
import { NotFoundPage } from './NotFoundPage';

/** Trang tạm cho các chức năng chưa làm (sẽ thay bằng trang thật ở GĐ2–GĐ4). */
export function ComingSoonPage({ role }: { role: Role }) {
  const { pageKey = '' } = useParams();
  const navigate = useNavigate();
  const found = findMenuItem(role, pageKey);
  if (!found) return <NotFoundPage embedded />;

  return (
    <>
      <PageHeader crumb={crumbOf(role, pageKey)} title={found.item.label} />
      <Card>
        <EmptyState
          icon="clock"
          title="Chức năng đang được xây dựng"
          description={`Trang "${found.item.label}" sẽ có ở Giai đoạn ${PHASE_OF_ROLE[role]}.`}
          action={
            <Button icon="home" onClick={() => navigate(menuPath(role, 'home'))}>
              Về trang chủ
            </Button>
          }
        />
      </Card>
    </>
  );
}
