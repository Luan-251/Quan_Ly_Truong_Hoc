import {
  DAY_OF_WEEK_LABELS,
  addMinutes,
  formatDateKey,
  isoDayOfWeek,
  timeToMinutes,
  type AdjustmentInput,
  type AdjustmentPreview,
  type DateKey,
  type Lesson,
  type LessonStatus,
  type PeriodInfo,
} from '@school/shared';

/*
 * Lập kế hoạch "Điều chỉnh lịch theo ngày" (hàm thuần, không gọi CSDL → dễ test).
 * Từ: ngày + phạm vi + khoảng tiết + loại điều chỉnh
 * Ra: lỗi / cảnh báo, số lớp – tiết – học sinh bị ảnh hưởng, bảng trước → sau,
 *     và danh sách thay đổi tiết (LessonOverride) sẽ ghi khi áp dụng.
 */

export interface PlanClass {
  id: string;
  name: string;
  grade: number;
  studentCount: number;
}

export interface SourceSlot {
  classId: string;
  periodNumber: number;
  subjectId: string;
  subjectName: string;
  teacherId: string | null;
  room: string | null;
}

export interface PlanContext {
  today: DateKey;
  year: { startDate: DateKey; endDate: DateKey };
  semesters: { name: string; startDate: DateKey; endDate: DateKey }[];
  periods: PeriodInfo[];
  /** Các lớp thuộc phạm vi đã chọn */
  classes: PlanClass[];
  /** Tiết hiện có trong ngày (đã áp thay đổi thủ công) của các lớp trên */
  lessons: Lesson[];
  /** Ngày nghỉ áp dụng cho ngày này (tên) */
  holidayName: string | null;
  /** TKB của thứ nguồn (khi dạy bù) */
  sourceSlots: SourceSlot[];
  /** Điều chỉnh khác đã có trong ngày, kèm lớp + tiết bị ảnh hưởng */
  existing: { title: string; classIds: string[]; fromPeriod: number; toPeriod: number }[];
}

export interface PlannedOverride {
  classId: string;
  periodNumber: number;
  status: LessonStatus;
  subjectId: string | null;
  teacherId: string | null;
  room: string | null;
  startTime: string | null;
  endTime: string | null;
  note: string;
}

export function adjustmentTitleOf(input: AdjustmentInput): string {
  switch (input.type) {
    case 'DAY_OFF':
      return 'Nghỉ học';
    case 'SHORTEN':
      return `Rút ngắn tiết còn ${input.shortenMinutes ?? 0} phút`;
    case 'MAKEUP':
      return `Học bù theo TKB ${DAY_OF_WEEK_LABELS[input.sourceDayOfWeek ?? 1]}`;
    case 'ACTIVITY':
      return `Hoạt động: ${input.activityName ?? ''}`;
    case 'RESCHEDULE': {
      const s = input.shiftMinutes ?? 0;
      return `Dời giờ ${s >= 0 ? 'muộn' : 'sớm'} ${Math.abs(s)} phút`;
    }
  }
}

/**
 * Giờ mới khi rút ngắn: tiết đầu của mỗi buổi giữ giờ bắt đầu cũ,
 * các tiết sau nối tiếp, giữ nguyên thời gian ra chơi giữa các tiết như TKB gốc.
 */
export function shortenedTimes(
  periods: PeriodInfo[],
  numbers: number[],
  minutes: number,
): Map<number, { start: string; end: string }> {
  const out = new Map<number, { start: string; end: string }>();
  let cursor: number | null = null;
  let prev: PeriodInfo | null = null;
  for (const n of numbers) {
    const p = periods.find((x) => x.number === n);
    if (!p) continue;
    if (cursor === null || !prev || prev.session !== p.session || prev.number + 1 !== p.number) {
      cursor = timeToMinutes(p.startTime);
    } else {
      // Giữ khoảng nghỉ gốc giữa tiết trước và tiết này
      cursor += timeToMinutes(p.startTime) - timeToMinutes(prev.endTime);
    }
    const start: number = cursor;
    const end: number = start + minutes;
    out.set(n, { start: addMinutes('00:00', start), end: addMinutes('00:00', end) });
    cursor = end;
    prev = p;
  }
  return out;
}

export function planAdjustment(
  input: AdjustmentInput,
  ctx: PlanContext,
): AdjustmentPreview & { overrides: PlannedOverride[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const d = input.date;
  const dow = isoDayOfWeek(d);

  // ---------- Kiểm tra ----------
  if (dow === 7) {
    errors.push('Chủ nhật không có thời khóa biểu. Muốn học bù vào cuối tuần, hãy chọn Thứ 7.');
  }
  if (d < ctx.year.startDate || d > ctx.year.endDate) {
    errors.push(
      `Ngày nằm ngoài năm học (${formatDateKey(ctx.year.startDate)} – ${formatDateKey(ctx.year.endDate)}).`,
    );
  } else if (!ctx.semesters.some((s) => s.startDate <= d && d <= s.endDate)) {
    warnings.push('Ngày nằm trong thời gian nghỉ giữa hai học kỳ.');
  }
  if (ctx.holidayName) {
    if (input.type === 'DAY_OFF' || input.type === 'SHORTEN' || input.type === 'RESCHEDULE') {
      errors.push(`Ngày này đã là ngày nghỉ: ${ctx.holidayName}.`);
    } else warnings.push(`Ngày này đang là ngày nghỉ: ${ctx.holidayName}.`);
  }
  if (d < ctx.today) warnings.push('Ngày đã qua: thay đổi chỉ để lưu vết, không gửi thông báo.');
  if (ctx.classes.length === 0) errors.push('Phạm vi không có lớp nào.');
  if (input.type === 'MAKEUP') {
    if (!input.sourceDayOfWeek) errors.push('Chọn thứ có thời khóa biểu dùng để dạy bù.');
    else if (input.sourceDayOfWeek === dow) {
      errors.push(
        `Ngày ${formatDateKey(d)} là ${DAY_OF_WEEK_LABELS[dow]}: chọn TKB của một thứ khác để học bù.`,
      );
    }
  }
  if (input.type === 'SHORTEN' && !input.shortenMinutes) errors.push('Chọn thời lượng mỗi tiết.');
  if (input.type === 'ACTIVITY' && !input.activityName?.trim()) errors.push('Nhập tên hoạt động.');
  if (input.type === 'RESCHEDULE' && !input.shiftMinutes) errors.push('Nhập số phút dời giờ.');
  if (!input.reason.trim()) errors.push('Nhập lý do để giáo viên và học sinh nắm được.');
  if (!input.responsible.trim()) errors.push('Nhập người phụ trách.');
  const classIds = new Set(ctx.classes.map((c) => c.id));
  for (const x of ctx.existing) {
    const overlapClass = x.classIds.some((id) => classIds.has(id));
    const overlapPeriod = x.fromPeriod <= input.toPeriod && input.fromPeriod <= x.toPeriod;
    if (overlapClass && overlapPeriod) errors.push(`Trùng với điều chỉnh đã có: ${x.title}.`);
  }

  // ---------- Lập thay đổi ----------
  const numbers = ctx.periods
    .map((p) => p.number)
    .filter((n) => n >= input.fromPeriod && n <= input.toPeriod);
  const periodOf = new Map(ctx.periods.map((p) => [p.number, p]));
  const times =
    input.type === 'SHORTEN' && input.shortenMinutes
      ? shortenedTimes(ctx.periods, numbers, input.shortenMinutes)
      : null;
  const title = adjustmentTitleOf(input);
  const note = `${title}. ${input.reason.trim()}`.trim();
  const overrides: PlannedOverride[] = [];
  const active = (l: Lesson) => l.status !== 'MOVED' && l.status !== 'CANCELLED';

  for (const cls of ctx.classes) {
    for (const n of numbers) {
      const cur = ctx.lessons.find(
        (l) => l.classId === cls.id && l.periodNumber === n && active(l),
      );
      const base = {
        classId: cls.id,
        periodNumber: n,
        subjectId: null,
        teacherId: null,
        room: null,
        startTime: null,
        endTime: null,
      };
      switch (input.type) {
        case 'DAY_OFF':
          if (cur) overrides.push({ ...base, status: 'CANCELLED', note });
          break;
        case 'MAKEUP': {
          const src = ctx.sourceSlots.find((s) => s.classId === cls.id && s.periodNumber === n);
          if (src) {
            overrides.push({
              ...base,
              status: 'MAKEUP',
              subjectId: src.subjectId,
              teacherId: src.teacherId,
              room: src.room,
              note,
            });
          } else if (cur) overrides.push({ ...base, status: 'CANCELLED', note });
          break;
        }
        case 'SHORTEN': {
          const t = times?.get(n);
          if (cur && t) {
            overrides.push({
              ...base,
              status: 'SHORTENED',
              subjectId: cur.subject?.id ?? null,
              room: cur.room,
              startTime: t.start,
              endTime: t.end,
              note,
            });
          }
          break;
        }
        case 'RESCHEDULE': {
          const p = periodOf.get(n);
          if (cur && p) {
            overrides.push({
              ...base,
              status: 'SHORTENED',
              subjectId: cur.subject?.id ?? null,
              room: cur.room,
              startTime: addMinutes(p.startTime, input.shiftMinutes ?? 0),
              endTime: addMinutes(p.endTime, input.shiftMinutes ?? 0),
              note,
            });
          }
          break;
        }
        case 'ACTIVITY':
          // Tên hoạt động lưu ở ghi chú (trang TKB hiển thị thay tên môn)
          overrides.push({
            ...base,
            status: 'ACTIVITY',
            note: input.activityName?.trim() || 'Hoạt động',
          });
          break;
      }
    }
  }

  // ---------- Bảng trước → sau của lớp mẫu ----------
  // Lớp mẫu: lớp đầu tiên có tiết bị thay đổi (ưu tiên hơn lớp không đổi gì)
  const sample =
    ctx.classes.find((c) => overrides.some((o) => o.classId === c.id)) ?? ctx.classes[0] ?? null;
  const rows: AdjustmentPreview['rows'] = sample
    ? numbers.map((n) => {
        const p = periodOf.get(n) as PeriodInfo;
        const cur = ctx.lessons.find(
          (l) => l.classId === sample.id && l.periodNumber === n && active(l),
        );
        const ov = overrides.find((o) => o.classId === sample.id && o.periodNumber === n);
        const src = ctx.sourceSlots.find((s) => s.classId === sample.id && s.periodNumber === n);
        const after = !ov
          ? (cur?.subject?.name ?? null)
          : ov.status === 'CANCELLED'
            ? 'Nghỉ'
            : ov.status === 'MAKEUP'
              ? (src?.subjectName ?? null)
              : ov.status === 'ACTIVITY'
                ? ov.note
                : (cur?.subject?.name ?? null);
        return {
          periodNumber: n,
          beforeTime: `${cur?.startTime ?? p.startTime}–${cur?.endTime ?? p.endTime}`,
          before: cur?.subject?.name ?? cur?.activityName ?? null,
          afterTime: `${ov?.startTime ?? p.startTime}–${ov?.endTime ?? p.endTime}`,
          after,
          status: (ov?.status as AdjustmentPreview['rows'][number]['status']) ?? null,
        };
      })
    : [];

  if (!overrides.length && !errors.length)
    warnings.push('Không có tiết nào bị thay đổi với lựa chọn này.');
  const affected = new Set(overrides.map((o) => o.classId));
  return {
    errors,
    warnings,
    title,
    classNames: ctx.classes.map((c) => c.name),
    classCount: ctx.classes.length,
    lessonCount: overrides.length,
    studentCount: ctx.classes
      .filter((c) => affected.has(c.id))
      .reduce((a, c) => a + c.studentCount, 0),
    sampleClass: sample?.name ?? null,
    rows,
    overrides,
  };
}
