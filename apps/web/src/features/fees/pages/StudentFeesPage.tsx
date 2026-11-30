import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FEE_STATUS_LABELS,
  formatDateKey,
  type FeeItem,
  type FeeStatus,
  type MyFees,
} from '@school/shared';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  InfoBox,
  KeyValue,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Sub,
  Table,
  toast,
  type BadgeColor,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { api, errorMessage } from '@/lib/api-client';
import { formatDate, formatMoney } from '@/lib/format';

const STATUS_COLOR: Record<FeeStatus, BadgeColor> = {
  PAID: 'green',
  EXEMPT: 'cyan',
  PENDING: 'purple',
  UNPAID: 'amber',
  OVERDUE: 'red',
};
const payable = (f: FeeItem) => f.status === 'UNPAID' || f.status === 'OVERDUE';

/** Hộp hướng dẫn chuyển khoản cho một hoặc nhiều khoản */
function PayModal({
  items,
  data,
  onClose,
}: {
  items: FeeItem[] | null;
  data: MyFees;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const report = useMutation({
    mutationFn: (ids: string[]) => api.post('/fees/me/report-transfer', { feeIds: ids }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fees'] }),
  });
  if (!items) return null;
  const sum = items.reduce((a, b) => a + b.amount, 0);
  const content = `${data.bank.transferPrefix} ${items.length > 1 ? 'TONGHOP' : items[0]?.name.slice(0, 20)}`;
  return (
    <Modal
      open
      wide
      title="Thanh toán chuyển khoản"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Đóng</Button>
          <Button
            variant="primary"
            loading={report.isPending}
            onClick={async () => {
              try {
                await report.mutateAsync(items.map((i) => i.id));
                toast('Đã ghi nhận, nhà trường sẽ đối soát và gửi biên lai qua email phụ huynh');
                onClose();
              } catch (e) {
                toast(errorMessage(e), 'error');
              }
            }}
          >
            Tôi đã chuyển khoản
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-2 rounded-lg bg-card2 p-4">
        <KeyValue label="Ngân hàng" value={data.bank.bankName} />
        <KeyValue label="Số tài khoản" value={data.bank.accountNumber} />
        <KeyValue label="Chủ tài khoản" value={data.bank.accountName} />
        <KeyValue label="Số tiền" value={formatMoney(sum)} />
        <KeyValue label="Nội dung" value={content} />
      </div>
      <Table
        rows={items}
        rowKey={(f) => f.id}
        columns={[
          { key: 'k', header: 'Khoản', render: (f) => f.name },
          {
            key: 'a',
            header: 'Số tiền',
            align: 'right',
            render: (f) => <span className="num">{formatMoney(f.amount)}</span>,
          },
        ]}
      />
      <InfoBox tone="amber" icon="alert">
        Chưa kết nối cổng thanh toán ngân hàng. Sau khi chuyển khoản, bấm “Tôi đã chuyển khoản”:
        khoản thu chuyển sang “Chờ đối soát” cho đến khi nhà trường xác nhận.
      </InfoBox>
    </Modal>
  );
}

/** Học sinh: Học phí & khoản thu */
export function StudentFeesPage() {
  const [yearId, setYearId] = useState<string | undefined>();
  const q = useQuery({
    queryKey: ['fees', 'me', yearId ?? 'current'],
    queryFn: () =>
      api.get<MyFees>('/fees/me', { params: { schoolYearId: yearId } }).then((r) => r.data),
  });
  const [paying, setPaying] = useState<FeeItem[] | null>(null);
  const d = q.data;
  const counted = (d?.items ?? []).filter((f) => f.status !== 'EXEMPT');
  const total = counted.reduce((a, b) => a + b.amount, 0);
  const paid = counted.filter((f) => f.status === 'PAID').reduce((a, b) => a + b.amount, 0);
  const due = (d?.items ?? []).filter(payable);

  return (
    <>
      <PageHeader
        crumb={crumbOf('STUDENT', 'hoc-phi')}
        title="Học phí & khoản thu"
        actions={
          d && (
            <Select
              aria-label="Năm học"
              value={d.schoolYearId}
              onChange={(e) => setYearId(e.target.value)}
              options={d.schoolYears.map((y) => ({
                value: y.id,
                label: `Năm học ${y.name.replace('–', ' – ')}`,
              }))}
            />
          )
        }
      />
      {q.isLoading ? (
        <LoadingState />
      ) : !d ? (
        <Card>
          <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
            <StatCard
              icon="dollar"
              tone="pri"
              label="Tổng phải nộp"
              value={formatMoney(total)}
              valueClassName="text-[22px]"
            />
            <StatCard
              icon="check"
              tone="green"
              label="Đã nộp"
              value={formatMoney(paid)}
              valueClassName="text-[22px]"
            />
            <StatCard
              icon="alert"
              tone="amber"
              label="Còn phải nộp"
              value={formatMoney(total - paid)}
              valueClassName="text-[22px]"
            />
          </div>
          <Card
            fill
            title="Các khoản thu"
            actions={
              <Button
                variant="primary"
                icon="dollar"
                disabled={due.length === 0}
                onClick={() => setPaying(due)}
              >
                Thanh toán tất cả
              </Button>
            }
          >
            <Table
              caption="Các khoản thu"
              rows={d.items}
              rowKey={(f) => f.id}
              empty="Không có khoản thu nào trong năm học này."
              columns={[
                {
                  key: 'k',
                  header: 'Khoản thu',
                  render: (f) => (
                    <>
                      {f.name}
                      {(f.note || f.paidAt) && (
                        <Sub>{f.note ?? `Nộp ngày ${formatDate(f.paidAt)}`}</Sub>
                      )}
                    </>
                  ),
                },
                {
                  key: 'a',
                  header: 'Số tiền',
                  align: 'right',
                  render: (f) => <span className="num">{formatMoney(f.amount)}</span>,
                },
                {
                  key: 'd',
                  header: 'Hạn nộp',
                  render: (f) => (
                    <span className="num">{f.dueDate ? formatDateKey(f.dueDate) : '—'}</span>
                  ),
                },
                {
                  key: 's',
                  header: 'Trạng thái',
                  render: (f) => (
                    <Badge color={STATUS_COLOR[f.status]}>{FEE_STATUS_LABELS[f.status]}</Badge>
                  ),
                },
                {
                  key: 'x',
                  header: '',
                  align: 'right',
                  render: (f) =>
                    payable(f) ? (
                      <Button size="sm" variant="primary" onClick={() => setPaying([f])}>
                        Thanh toán
                      </Button>
                    ) : null,
                },
              ]}
            />
          </Card>
          <InfoBox tone="cyan" icon="shield">
            Nhà trường không thu quỹ ngoài danh mục đã được Hội đồng trường thông qua. Biên lai điện
            tử được gửi về email phụ huynh sau khi giao dịch được đối soát.
          </InfoBox>
          <PayModal items={paying} data={d} onClose={() => setPaying(null)} />
        </>
      )}
    </>
  );
}
