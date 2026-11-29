import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { addDays, monthRange, startOfWeek, todayKey, type DateKey } from '@school/shared';
import { useSearchParams } from 'react-router-dom';
import { timetableApi, type TimetableSource } from './api';

/** Năm học hiện tại (ít thay đổi nên lưu cache lâu). */
export function useSchoolYear() {
  return useQuery({
    queryKey: ['school-year', 'current'],
    queryFn: timetableApi.currentYear,
    staleTime: 10 * 60_000,
  });
}

export function useTimetableRange(source: TimetableSource, from: DateKey, to: DateKey) {
  return useQuery({
    queryKey: ['timetable', source, from, to],
    queryFn: () => timetableApi.range(source, from, to),
    // Giữ dữ liệu tuần cũ trong lúc tải tuần mới → không bị nháy trắng khi bấm chuyển tuần
    placeholderData: keepPreviousData,
  });
}

export type ViewMode = 'tuan' | 'thang';

/**
 * Trạng thái xem lịch lưu trên URL (?xem=thang&ngay=2026-11-30)
 * để bấm "Quay lại" trên trình duyệt / điện thoại vẫn giữ đúng tuần/tháng đang xem.
 */
export function useCalendarState() {
  const [params, setParams] = useSearchParams();
  const mode: ViewMode = params.get('xem') === 'thang' ? 'thang' : 'tuan';
  const raw = params.get('ngay');
  const anchor: DateKey = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : todayKey();
  const weekStart = startOfWeek(anchor);
  const year = Number(anchor.slice(0, 4));
  const month = Number(anchor.slice(5, 7));

  const update = (next: { mode?: ViewMode; anchor?: DateKey }) => {
    const p = new URLSearchParams(params);
    const m = next.mode ?? mode;
    if (m === 'thang') p.set('xem', 'thang');
    else p.delete('xem');
    const a = next.anchor ?? anchor;
    if (a === todayKey()) p.delete('ngay');
    else p.set('ngay', a);
    setParams(p, { replace: true });
  };

  return {
    mode,
    anchor,
    weekStart,
    weekEnd: addDays(weekStart, 6),
    year,
    month,
    monthFrom: monthRange(year, month).from,
    monthTo: monthRange(year, month).to,
    setMode: (m: ViewMode) => update({ mode: m }),
    setView: (m: ViewMode, a: DateKey) => update({ mode: m, anchor: a }),
    setAnchor: (a: DateKey) => update({ anchor: a }),
    stepWeek: (n: number) => update({ anchor: addDays(weekStart, 7 * n) }),
    stepMonth: (n: number) => {
      const mm = month + n;
      const y = mm < 1 ? year - 1 : mm > 12 ? year + 1 : year;
      const m = mm < 1 ? 12 : mm > 12 ? 1 : mm;
      update({ anchor: `${y}-${String(m).padStart(2, '0')}-01` });
    },
    goToday: () => update({ anchor: todayKey() }),
  };
}
