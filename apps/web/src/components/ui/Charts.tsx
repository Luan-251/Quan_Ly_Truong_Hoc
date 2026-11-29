import { cn } from '@/lib/cn';
import { fmtScore, scoreColor } from '@/lib/score';

/**
 * Biểu đồ cột điểm TB các môn (thang 0–10), có chú thích màu.
 * Dựng bằng thẻ div (không cần thư viện biểu đồ) để nhẹ và chạy tốt trên app điện thoại.
 */
export function ScoreBars({
  items,
  max = 10,
  label = 'Biểu đồ điểm trung bình môn',
}: {
  items: { label: string; value: number | null }[];
  max?: number;
  label?: string;
}) {
  return (
    <div>
      <div
        role="img"
        aria-label={`${label}: ${items.map((i) => `${i.label} ${fmtScore(i.value)}`).join(', ')}`}
        className="flex h-[240px] items-end gap-2 border-b border-line pt-3"
        style={{
          background: 'repeating-linear-gradient(to top, transparent 0 47px, var(--hov) 47px 48px)',
        }}
      >
        {items.map((it) => (
          <div
            key={it.label}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
          >
            <span className="num text-[11px] font-semibold">{fmtScore(it.value)}</span>
            <i
              className="block w-[min(28px,70%)] rounded-t"
              style={{
                height: `${Math.max(4, ((it.value ?? 0) / max) * 190)}px`,
                background: it.value === null ? 'var(--track)' : scoreColor(it.value),
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2" aria-hidden="true">
        {items.map((it) => (
          <span
            key={it.label}
            title={it.label}
            className="flex-1 truncate text-center text-[11px] text-mut"
          >
            {it.label}
          </span>
        ))}
      </div>
      <Legend
        className="mt-3"
        items={[
          ['var(--green)', '≥ 8.0'],
          ['var(--pri)', '6.5 – 7.9'],
          ['var(--amber)', '< 6.5'],
        ]}
      />
    </div>
  );
}

/** Chú thích màu dạng chấm tròn */
export function Legend({ items, className }: { items: [string, string][]; className?: string }) {
  return (
    <div className={cn('flex flex-wrap gap-4 text-xs text-mut', className)}>
      {items.map(([c, l]) => (
        <span key={l} className="inline-flex items-center">
          <i className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: c }} />
          {l}
        </span>
      ))}
    </div>
  );
}

/** Biểu đồ vòng tròn tiến độ (0–1) với chữ ở giữa */
export function Donut({ value, big, sub }: { value: number; big: string; sub: string }) {
  const p = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      role="img"
      aria-label={`${big} ${sub}`}
      className="mx-auto grid h-[200px] w-[200px] place-items-center rounded-full"
      style={{
        background: `conic-gradient(var(--green) 0 ${p}%, var(--track) ${p}% 100%)`,
        boxShadow: '0 0 0 8px var(--card), 0 0 0 12px var(--pri)',
      }}
    >
      <div className="grid h-[150px] w-[150px] place-items-center rounded-full bg-card text-center">
        <div>
          <div className="num text-[30px] font-bold">{big}</div>
          <div className="text-xs text-mut">{sub}</div>
        </div>
      </div>
    </div>
  );
}
