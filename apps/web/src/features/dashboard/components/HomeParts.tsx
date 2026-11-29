import type { Role } from '@school/shared';
import { Link } from 'react-router-dom';
import { Avatar, Card, Icon, KeyValue } from '@/components/ui';
import { menuPath } from '@/app/menu';

/** Thẻ số liệu nhanh có nền màu (VD "Lịch học trong tuần: 37 tiết") */
export function QuickCard({
  to,
  tone,
  label,
  value,
  unit,
}: {
  to: string;
  tone: 'cyan' | 'amber';
  label: string;
  value: number;
  unit: string;
}) {
  return (
    <Link
      to={to}
      className="rounded-[10px] px-5 pb-5 pt-4 no-underline"
      style={{
        color: `var(--${tone})`,
        background: `color-mix(in srgb, var(--${tone}) 16%, var(--card))`,
      }}
    >
      <div className="text-xs">{label}</div>
      <div className="num text-[40px] font-semibold leading-tight">{value}</div>
      <div className="text-xs">{unit} · Xem chi tiết</div>
    </Link>
  );
}

/** Thẻ thông tin người dùng: ảnh đại diện + 2 cột thông tin */
export function PersonCard({
  title,
  name,
  avatarColor,
  detailsTo,
  columns,
}: {
  title: string;
  name: string;
  avatarColor: string;
  detailsTo: string;
  columns: [string, string][][];
}) {
  return (
    <Card title={title}>
      <div className="flex flex-wrap items-start gap-10">
        <div className="flex flex-col items-center gap-2.5">
          <Avatar name={name} color={avatarColor} size={120} />
          <Link to={detailsTo} className="text-xs text-pri">
            Xem chi tiết
          </Link>
        </div>
        {columns.map((col, i) => (
          <div key={i} className="flex min-w-[220px] flex-1 flex-col gap-3 pt-2">
            {col.map(([k, v]) => (
              <KeyValue key={k} label={k} value={v} />
            ))}
          </div>
        ))}
      </div>
    </Card>
  );
}

/** Thẻ "Nhắc nhở mới, chưa xem" */
export function UnreadCard({ count, to }: { count: number; to: string }) {
  return (
    <section className="flex items-center rounded-[10px] border border-line bg-card px-5 py-4">
      <div className="flex-1">
        <div>Nhắc nhở mới, chưa xem</div>
        <div className="num text-[40px] font-semibold leading-tight">{count}</div>
        <Link to={to} className="text-xs text-pri">
          Xem chi tiết
        </Link>
      </div>
      <span className="grid h-10 w-10 place-items-center rounded-full border border-line2">
        <Icon name="bell" size={18} />
      </span>
    </section>
  );
}

/** Hàng ô lối tắt; `badge` = số đỏ ở góc ô có key tương ứng */
export function ShortcutTiles({
  role,
  tiles,
  badges = {},
}: {
  role: Role;
  tiles: [string, string, string][];
  badges?: Record<string, number>;
}) {
  return (
    <nav
      aria-label="Lối tắt"
      className="grid gap-3.5"
      style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))' }}
    >
      {tiles.map(([key, label, icon]) => (
        <Link
          key={key}
          to={menuPath(role, key)}
          className="relative flex flex-col items-center gap-3 rounded-lg border border-transparent bg-card px-2.5 pb-[18px] pt-[22px] text-center text-[13px] text-txt no-underline hover:border-line2 hover:bg-card2"
        >
          <span className="text-pri">
            <Icon name={icon} size={34} />
          </span>
          {label}
          {(badges[key] ?? 0) > 0 && (
            <span className="absolute right-3 top-3 grid h-4 min-w-4 place-items-center rounded-full bg-red px-1 text-[10px] font-bold text-white">
              {badges[key]}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}

/** Dòng chỉ số có chấm màu dưới biểu đồ vòng */
export function ProgressRows({ rows }: { rows: [string, string, string][] }) {
  return (
    <div className="mt-[18px] flex flex-col gap-2.5">
      {rows.map(([a, b, c]) => (
        <div key={a} className="flex items-center gap-2.5">
          <i className="h-2 w-2 rounded-full" style={{ background: `var(--${c})` }} />
          <span className="flex-1 text-mut">{a}</span>
          <b className="num">{b}</b>
        </div>
      ))}
    </div>
  );
}
