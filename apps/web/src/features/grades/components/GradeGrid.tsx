import { parseScore } from '@school/shared';
import { Avatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import { fmtScore, scoreTextClass } from '@/lib/score';
import { rowAverage, type EditRow, type Field } from '../grid-utils';

interface GradeGridProps {
  rows: EditRow[];
  regularColumns: number;
  locked: boolean;
  onChange: (studentId: string, field: Field, value: string) => void;
}

/**
 * Bảng nhập điểm: mỗi ô kiểm tra hợp lệ ngay khi gõ (viền đỏ nếu sai), TB môn tự tính.
 * Phím Enter: xuống ô cùng cột ở dòng dưới (nhập nhanh theo cột như sổ điểm).
 */
export function GradeGrid({ rows, regularColumns, locked, onChange }: GradeGridProps) {
  const fields: { label: string; field: Field; get: (r: EditRow) => string }[] = [
    ...Array.from({ length: regularColumns }, (_, i) => ({
      label: `TX${i + 1}`,
      field: { kind: 'regular', index: i } as Field,
      get: (r: EditRow) => r.regular[i] ?? '',
    })),
    { label: 'Giữa kỳ', field: { kind: 'midterm' }, get: (r) => r.midterm },
    { label: 'Cuối kỳ', field: { kind: 'final' }, get: (r) => r.final },
  ];

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>, row: number, col: number) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const next = document.querySelector<HTMLInputElement>(
      `input[data-cell="${row + (e.shiftKey ? -1 : 1)}-${col}"]`,
    );
    next?.focus();
    next?.select();
  };

  return (
    <div className="relative min-h-0 max-h-[70dvh] overflow-auto md:max-h-none">
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">Bảng nhập điểm</caption>
        <thead>
          <tr>
            {['STT', 'Học sinh', ...fields.map((f) => f.label), 'TB môn'].map((h, i, a) => (
              <th
                key={h}
                scope="col"
                className={cn(
                  'sticky top-0 z-[2] whitespace-nowrap bg-card2 px-3 py-2.5 font-medium text-mut',
                  i === 1 ? 'text-left' : 'text-center',
                  i === 0 && 'left-0 z-[3] min-w-12',
                  i === 1 && 'left-12 z-[3]',
                  i === 0 && 'rounded-l-md',
                  i === a.length - 1 && 'rounded-r-md',
                )}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => {
            const avg = rowAverage(r);
            return (
              <tr key={r.studentId}>
                <td className="num sticky left-0 z-[1] min-w-12 border-b border-line bg-card px-3 py-2 text-center">
                  {ri + 1}
                </td>
                <td className="sticky left-12 z-[1] border-b border-line bg-card px-3 py-2">
                  <div className="flex min-w-[180px] items-center gap-2.5">
                    <Avatar name={r.fullName} color={r.avatarColor} size={28} />
                    <div>
                      <div>{r.fullName}</div>
                      <div className="text-[11px] text-mut">{r.code}</div>
                    </div>
                  </div>
                </td>
                {fields.map((f, ci) => {
                  const text = f.get(r);
                  const parsed = parseScore(text);
                  return (
                    <td key={f.label} className="border-b border-line px-1.5 py-2 text-center">
                      <input
                        data-cell={`${ri}-${ci}`}
                        inputMode="decimal"
                        aria-label={`${r.fullName} – ${f.label}`}
                        aria-invalid={!parsed.ok}
                        title={parsed.ok ? undefined : parsed.error}
                        readOnly={locked}
                        value={text}
                        onChange={(e) => onChange(r.studentId, f.field, e.target.value)}
                        onKeyDown={(e) => onKey(e, ri, ci)}
                        className={cn(
                          'input num w-[62px] px-1.5 py-1.5 text-center',
                          !parsed.ok && 'input-error',
                        )}
                      />
                    </td>
                  );
                })}
                <td className="border-b border-line px-3 py-2 text-center">
                  <b className={cn('num', scoreTextClass(avg?.value ?? null))}>
                    {fmtScore(avg?.value ?? null)}
                    {avg?.provisional ? '*' : ''}
                  </b>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
