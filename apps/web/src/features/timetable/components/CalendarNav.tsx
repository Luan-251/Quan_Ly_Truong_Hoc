import { addDays, formatDateKey, schoolWeekNumber, startOfWeek, todayKey } from '@school/shared';
import { Button, Icon, Segmented } from '@/components/ui';
import type { ViewMode } from '../hooks';

function IconButton({
  icon,
  label,
  onClick,
}: {
  icon: 'left' | 'right';
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid h-[34px] w-[34px] place-items-center rounded-md border border-line2 text-mut hover:bg-hov hover:text-txt"
    >
      <Icon name={icon} size={16} />
    </button>
  );
}

/** Thanh điều hướng tuần: ‹ Tuần 13 · tuần này (30/11 – 06/12/2026) › [Hôm nay] */
export function WeekNav({
  weekStart,
  yearStart,
  onStep,
  onToday,
}: {
  weekStart: string;
  yearStart?: string;
  onStep: (n: number) => void;
  onToday: () => void;
}) {
  const isThisWeek = startOfWeek(todayKey()) === weekStart;
  const end = addDays(weekStart, 6);
  const week = yearStart ? schoolWeekNumber(yearStart, weekStart) : null;
  return (
    <div className="flex items-center gap-2">
      <IconButton icon="left" label="Tuần trước" onClick={() => onStep(-1)} />
      <div className="min-w-[150px] text-center">
        <div className="font-semibold">
          {week !== null && week >= 1 ? `Tuần ${week}` : 'Tuần'}
          {isThisWeek ? ' · tuần này' : ''}
        </div>
        <div className="num text-xs text-mut">
          {formatDateKey(weekStart).slice(0, 5)} – {formatDateKey(end)}
        </div>
      </div>
      <IconButton icon="right" label="Tuần sau" onClick={() => onStep(1)} />
      <Button onClick={onToday}>Hôm nay</Button>
    </div>
  );
}

/** Thanh điều hướng tháng: ‹ Tháng 11/2026 › [Tháng này] */
export function MonthNav({
  year,
  month,
  onStep,
  onToday,
}: {
  year: number;
  month: number;
  onStep: (n: number) => void;
  onToday: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <IconButton icon="left" label="Tháng trước" onClick={() => onStep(-1)} />
      <div className="num min-w-[120px] text-center font-semibold">
        Tháng {month}/{year}
      </div>
      <IconButton icon="right" label="Tháng sau" onClick={() => onStep(1)} />
      <Button onClick={onToday}>Tháng này</Button>
    </div>
  );
}

export function ViewModeSwitch({
  value,
  onChange,
}: {
  value: ViewMode;
  onChange: (v: ViewMode) => void;
}) {
  return (
    <Segmented
      label="Chế độ xem"
      value={value}
      onChange={onChange}
      options={[
        { value: 'tuan', label: 'Tuần' },
        { value: 'thang', label: 'Tháng' },
      ]}
    />
  );
}
