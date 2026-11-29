import { useNavigate } from 'react-router-dom';
import { Button, EmptyState } from '@/components/ui';

/** Trang 404. `embedded` = hiển thị bên trong khung ứng dụng (có sidebar). */
export function NotFoundPage({ embedded = false }: { embedded?: boolean }) {
  const navigate = useNavigate();
  const body = (
    <EmptyState
      icon="search"
      title="Không tìm thấy trang"
      description="Đường dẫn không tồn tại hoặc bạn không có quyền truy cập."
      action={
        <Button variant="primary" icon="home" onClick={() => navigate('/')}>
          Về trang chủ
        </Button>
      }
    />
  );
  return embedded ? body : <div className="grid min-h-full place-items-center">{body}</div>;
}
