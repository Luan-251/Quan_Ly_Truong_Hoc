import { cn } from '@/lib/cn';
import { schoolWeekNumber } from '@school/shared';
import { useState } from 'react';
import {
  Badge,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  FILL_GRID,
  ScrollArea,
} from '@/components/ui';
import { errorMessage } from '@/lib/api-client';
import type { TimetableSource } from '../api';
import { useCalendarState, useSchoolYear, useTimetableRange } from '../hooks';
import { countLessons, lessonsByDate, type LessonBlock } from '../utils';
import { MonthNav, ViewModeSwitch, WeekNav } from './CalendarNav';
import { LessonDetailModal } from './LessonDetailModal';
import { DayDetailModal, MonthCalendar, MonthSummary } from './MonthView';
import { TimetableLegend, WeekGrid } from './WeekGrid';

interface CalendarPageProps {
  source: TimetableSource;
  crumb: string;
  title: string;
  /** Tiêu đề thẻ, VD "Lịch học" / "Lịch dạy" */
  noun: string;
  /** Nhãn trong hộp chi tiết ngày, VD "Lớp 11A3" */
  contextLabel: string;
  /** Chip phụ cạnh số tiết, VD "định mức 17" */
  countSuffix?: string;
  teacherView?: boolean;
}

/**
 * Trang lịch có 2 chế độ Tuần / Tháng (dùng cho Thời khóa biểu học sinh và Lịch dạy giáo viên).
 * Chế độ Tuần không có khung phụ bên cạnh (theo yêu cầu); chế độ Tháng có thẻ tóm tắt tháng.
 */
export function CalendarPage(props: CalendarPageProps) {
  const cal = useCalendarState();
  const year = useSchoolYear();
  const monthMode = cal.mode === 'thang';
  const from = monthMode ? cal.monthFrom : cal.weekStart;
  const to = monthMode ? cal.monthTo : cal.weekEnd;
  const q = useTimetableRange(props.source, from, to);
  const [block, setBlock] = useState<LessonBlock | null>(null);
  const [dayKey, setDayKey] = useState<string | null>(null);

  const data = q.data;
  const yearStart = year.data?.startDate;
  const n = data ? countLessons(data.lessons) : 0;

  let body;
  if (q.isLoading) body = <LoadingState />;
  else if (q.isError || !data)
    body = <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  else if (monthMode)
    body = <MonthCalendar days={data.days} lessons={data.lessons} onDayClick={setDayKey} />;
  else
    body = (
      <>
        <WeekGrid
          weekStart={cal.weekStart}
          days={data.days}
          lessons={data.lessons}
          periods={data.periods}
          teacherView={props.teacherView}
          onLessonClick={setBlock}
        />
        <TimetableLegend />
      </>
    );

  const day = dayKey ? (data?.days.find((d) => d.date === dayKey) ?? null) : null;

  return (
    <>
      <PageHeader
        crumb={props.crumb}
        title={props.title}
        actions={
          <>
            <ViewModeSwitch value={cal.mode} onChange={cal.setMode} />
            {monthMode ? (
              <MonthNav
                year={cal.year}
                month={cal.month}
                onStep={cal.stepMonth}
                onToday={cal.goToday}
              />
            ) : (
              <WeekNav
                weekStart={cal.weekStart}
                yearStart={yearStart}
                onStep={cal.stepWeek}
                onToday={cal.goToday}
              />
            )}
          </>
        }
      />
      <div
        className={
          monthMode
            ? cn(FILL_GRID, 'min-[1100px]:grid-cols-[minmax(0,1fr)_360px]')
            : 'flex flex-col md:min-h-0 md:flex-1'
        }
      >
        <Card
          fill
          title={
            monthMode
              ? `${props.noun} tháng ${cal.month}/${cal.year}`
              : `${props.noun} tuần ${yearStart ? schoolWeekNumber(yearStart, cal.weekStart) : ''}`.trim()
          }
          actions={
            monthMode ? (
              <span className="text-xs text-mut">Bấm vào một ngày để xem chi tiết</span>
            ) : (
              <Badge color="cyan">
                {n} tiết{props.countSuffix ? ` · ${props.countSuffix}` : ''}
              </Badge>
            )
          }
        >
          <ScrollArea fill>{body}</ScrollArea>
        </Card>
        {monthMode && data && (
          <ScrollArea className="flex flex-col gap-5">
            <MonthSummary
              year={cal.year}
              month={cal.month}
              days={data.days}
              lessons={data.lessons}
            />
          </ScrollArea>
        )}
      </div>
      <LessonDetailModal block={block} onClose={() => setBlock(null)} />
      <DayDetailModal
        day={day}
        lessons={day ? (lessonsByDate(data?.lessons ?? []).get(day.date) ?? []) : []}
        yearStart={yearStart}
        contextLabel={props.contextLabel}
        onClose={() => setDayKey(null)}
        onViewWeek={(d) => {
          setDayKey(null);
          cal.setView('tuan', d);
        }}
      />
    </>
  );
}
