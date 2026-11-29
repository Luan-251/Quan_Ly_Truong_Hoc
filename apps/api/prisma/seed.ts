/**
 * Seed dữ liệu mẫu giống bản mẫu "Cổng thông tin THPT Sao Mai".
 * Chạy:  pnpm db:seed      (hoặc pnpm db:reset để xóa sạch rồi seed lại)
 *
 * Seed XÓA toàn bộ dữ liệu cũ rồi tạo lại, nên chạy bao nhiêu lần cũng ra cùng kết quả.
 */
import { Prisma, PrismaClient, type Gender, type LessonType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { DEFAULT_PERIODS } from '@school/shared';
import {
  AVATAR_COLORS,
  CLASSES,
  COMBINATIONS,
  EXAMS,
  FEES,
  HOLIDAYS,
  MINH_ANH,
  NEWS,
  REMINDERS,
  SAMPLE_PASSWORD,
  SUBJECTS,
  SURVEYS,
  TEACHERS,
  lessonTypeOf,
  rng,
  roomOf,
  rosterOf,
  teacherName,
  timetableOf,
} from './seed-data';

const prisma = new PrismaClient();

/** "dd/mm/yyyy" → Date (UTC 00:00) dùng cho cột @db.Date */
function d(dmy: string): Date {
  const [dd, mm, yyyy] = dmy.split('/').map(Number) as [number, number, number];
  return new Date(Date.UTC(yyyy, mm - 1, dd));
}

/** "dd/mm/yyyy HH:MM" giờ Việt Nam (UTC+7) → Date UTC */
function vnTime(text: string): Date {
  const [datePart, timePart = '00:00'] = text.split(' ');
  const [hh, mi] = timePart.split(':').map(Number) as [number, number];
  const base = d(datePart as string);
  return new Date(base.getTime() + ((hh - 7) * 60 + mi) * 60_000);
}

const id = () => randomUUID();

async function clearAll(): Promise<void> {
  // Xóa theo thứ tự con → cha để không vướng khóa ngoại
  const tables = [
    'AuditLog',
    'ProfileUpdateRequest',
    'SurveyResponse',
    'Survey',
    'Message',
    'ReminderRecipient',
    'Reminder',
    'News',
    'Fee',
    'Course',
    'LeaveRequest',
    'Attendance',
    'StudentEvaluation',
    'Grade',
    'GradeSheet',
    'ExamProctor',
    'Exam',
    'LessonOverride',
    'ScheduleAdjustment',
    'TimetableSlot',
    'TeachingAssignment',
    'Holiday',
    'Period',
    'Student',
    'Class',
    'Semester',
    'SchoolYear',
    'Teacher',
    'Subject',
    'RefreshToken',
    'User',
  ];
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${tables.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE`,
  );
}

async function main(): Promise<void> {
  console.log('→ Xóa dữ liệu cũ...');
  await clearAll();

  // Băm mật khẩu 1 lần, dùng chung cho mọi tài khoản mẫu (bcrypt chậm có chủ đích)
  const passwordHash = await bcrypt.hash(SAMPLE_PASSWORD, 10);

  // ---------------- Năm học, học kỳ, giờ tiết ----------------
  const year = await prisma.schoolYear.create({
    data: {
      name: '2026–2027',
      startDate: d('05/09/2026'),
      endDate: d('31/05/2027'),
      isCurrent: true,
    },
  });
  const hk1 = await prisma.semester.create({
    data: {
      schoolYearId: year.id,
      name: 'Học kỳ I',
      order: 1,
      startDate: d('05/09/2026'),
      endDate: d('10/01/2027'),
    },
  });
  const hk2 = await prisma.semester.create({
    data: {
      schoolYearId: year.id,
      name: 'Học kỳ II',
      order: 2,
      startDate: d('18/01/2027'),
      endDate: d('25/05/2027'),
    },
  });
  await prisma.period.createMany({
    data: DEFAULT_PERIODS.map((p) => ({
      schoolYearId: year.id,
      number: p.number,
      startTime: p.start,
      endTime: p.end,
      session: p.session,
    })),
  });

  // ---------------- Môn học ----------------
  const subjectId = new Map<string, string>();
  for (const [i, s] of SUBJECTS.entries()) {
    const { department: _dep, ...data } = s;
    const row = await prisma.subject.create({ data: { ...data, sortOrder: i + 1 } });
    subjectId.set(s.name, row.id);
  }
  const sid = (name: string) => {
    const v = subjectId.get(name);
    if (!v) throw new Error(`Không có môn ${name}`);
    return v;
  };

  // ---------------- Quản trị ----------------
  const admin = await prisma.user.create({
    data: {
      username: 'admin.phuc',
      passwordHash,
      role: 'ADMIN',
      fullName: 'Lê Hoàng Phúc',
      email: 'admin@saomai.example',
      avatarColor: '#e0533a',
    },
  });

  // ---------------- Giáo viên ----------------
  // teacherOf[lớp][môn] = id giáo viên dạy
  const teacherOf = new Map<string, Map<string, string>>(CLASSES.map((c) => [c, new Map()]));
  const homeroomOf = new Map<string, string>();
  const teacherUserId = new Map<string, string>(); // mã GV → userId
  const teacherRows: Prisma.TeacherCreateManyInput[] = [];
  const teacherUsers: Prisma.UserCreateManyInput[] = [];

  const addTeacher = (t: {
    code: string;
    fullName: string;
    female: boolean;
    department: string;
    subject: string;
    classes: string[];
    homeroom: string;
    status: 'ACTIVE' | 'MATERNITY_LEAVE';
  }) => {
    const userId = id();
    const teacherId = id();
    teacherUsers.push({
      id: userId,
      username: t.code,
      passwordHash,
      role: 'TEACHER',
      fullName: t.fullName,
      avatarColor: AVATAR_COLORS[teacherRows.length % AVATAR_COLORS.length] as string,
    });
    teacherRows.push({
      id: teacherId,
      userId,
      code: t.code,
      fullName: t.fullName,
      gender: (t.female ? 'FEMALE' : 'MALE') as Gender,
      department: t.department,
      mainSubjectId: sid(t.subject),
      status: t.status,
      position: 'Giáo viên',
      qualification: `Cử nhân Sư phạm ${t.subject}`,
      rank: 'Giáo viên THPT hạng III',
      joinedAt: d('15/08/2018'),
    });
    teacherUserId.set(t.code, userId);
    for (const c of t.classes) teacherOf.get(c)?.set(t.subject, teacherId);
    if (t.homeroom) homeroomOf.set(t.homeroom, teacherId);
    return teacherId;
  };

  // Màu avatar của cô Hà giống bản mẫu
  TEACHERS.forEach((t) => addTeacher(t));
  teacherUsers[0]!.avatarColor = '#7a4fe0';

  // Sinh thêm giáo viên để lớp nào cũng đủ giáo viên các môn (mỗi GV tối đa 6 lớp)
  const r = rng(2026);
  let nextCode = 700;
  for (const s of SUBJECTS.filter((x) => x.department)) {
    const missing = CLASSES.filter((c) => !teacherOf.get(c)?.has(s.name));
    for (let i = 0; i < missing.length; i += 6) {
      const n = teacherName(r);
      addTeacher({
        code: `GV${String(nextCode++).padStart(4, '0')}`,
        ...n,
        department: s.department as string,
        subject: s.name,
        classes: missing.slice(i, i + 6),
        homeroom: '',
        status: 'ACTIVE',
      });
    }
  }
  // GVCN cho các lớp còn lại: chọn GV dạy lớp đó mà chưa chủ nhiệm lớp nào
  const busy = new Set(homeroomOf.values());
  for (const c of CLASSES) {
    if (homeroomOf.has(c)) continue;
    const candidate = [...(teacherOf.get(c)?.values() ?? [])].find((tid) => !busy.has(tid));
    if (candidate) {
      homeroomOf.set(c, candidate);
      busy.add(candidate);
    }
  }
  // Hồ sơ chi tiết của cô Hà giống bản mẫu
  Object.assign(teacherUsers[0]!, { email: 'ha.tt@saomai.example', phone: '0907 245 316' });
  Object.assign(teacherRows[0]!, {
    dateOfBirth: d('02/09/1988'),
    address: '45 Nguyễn Trọng Tuyển, Q. Tân Bình',
    position: 'Giáo viên, Tổ phó',
    qualification: 'Thạc sĩ Hóa học – ĐH Sư phạm TP.HCM',
    rank: 'Giáo viên THPT hạng II',
    joinedAt: d('15/08/2014'),
  });
  await prisma.user.createMany({ data: teacherUsers });
  await prisma.teacher.createMany({ data: teacherRows });
  console.log(`✓ ${teacherRows.length} giáo viên`);

  // ---------------- Lớp ----------------
  const classId = new Map<string, string>();
  await prisma.class.createMany({
    data: CLASSES.map((name) => {
      const cid = id();
      classId.set(name, cid);
      return {
        id: cid,
        name,
        grade: Number(name.slice(0, 2)),
        schoolYearId: year.id,
        homeroomTeacherId: homeroomOf.get(name) ?? null,
        room: roomOf(name),
        combination: name === '11A3' ? COMBINATIONS[0] : COMBINATIONS[CLASSES.indexOf(name) % 3],
      };
    }),
  });
  const cid = (name: string) => classId.get(name) as string;

  // Phân công: các môn chuyên môn + HĐTN/SHL (GVCN) + GDĐP (GV Văn) + Chuyên đề Toán (GV Toán)
  const assignments: Prisma.TeachingAssignmentCreateManyInput[] = [];
  for (const c of CLASSES) {
    const m = teacherOf.get(c) as Map<string, string>;
    const hr = homeroomOf.get(c);
    if (hr) {
      m.set('HĐ trải nghiệm', hr);
      m.set('Sinh hoạt lớp', hr);
    }
    const van = m.get('Ngữ văn');
    if (van) m.set('GD địa phương', van);
    const toan = m.get('Toán');
    if (toan) m.set('Chuyên đề Toán', toan);
    for (const [subject, teacherId] of m) {
      assignments.push({ teacherId, classId: cid(c), subjectId: sid(subject) });
    }
  }
  await prisma.teachingAssignment.createMany({ data: assignments });

  // ---------------- Thời khóa biểu (HK1 + HK2 giống nhau) ----------------
  const slots: Prisma.TimetableSlotCreateManyInput[] = [];
  for (const c of CLASSES) {
    const grid = timetableOf(c);
    grid.forEach((day, di) =>
      day.forEach((cell, pi) => {
        if (!cell) return;
        const [subject, room] = cell;
        for (const sem of [hk1, hk2]) {
          slots.push({
            classId: cid(c),
            semesterId: sem.id,
            dayOfWeek: di + 1,
            periodNumber: pi + 1,
            subjectId: sid(subject),
            teacherId: teacherOf.get(c)?.get(subject) ?? null,
            room,
            lessonType: lessonTypeOf(subject, room) as LessonType,
          });
        }
      }),
    );
  }
  await prisma.timetableSlot.createMany({ data: slots });
  console.log(`✓ 36 lớp, ${slots.length} tiết TKB`);

  // ---------------- Học sinh (tất cả các lớp) ----------------
  const studentUsers: Prisma.UserCreateManyInput[] = [];
  const students: Prisma.StudentCreateManyInput[] = [];
  const studentsOf11A3: { id: string; userId: string; code: string; fullName: string }[] = [];
  const seq: Record<string, number> = { '10': 100, '11': 100, '12': 100 };
  const prefix: Record<string, string> = { '10': 'HS2026', '11': 'HS2025', '12': 'HS2024' };

  for (const c of CLASSES) {
    const g = c.slice(0, 2);
    for (const s of rosterOf(c)) {
      let code = s.code;
      if (!code) {
        // Mã tuần tự theo khối, bỏ qua mã đã dành cho học sinh mẫu
        do code = `${prefix[g]}${String(seq[g]!++).padStart(3, '0')}`;
        while (code === MINH_ANH.code);
      }
      const userId = id();
      const studentId = id();
      studentUsers.push({
        id: userId,
        username: code,
        passwordHash,
        role: 'STUDENT',
        fullName: s.fullName,
        phone: s.parentPhone,
        avatarColor: s.avatarColor,
      });
      students.push({
        id: studentId,
        userId,
        code,
        fullName: s.fullName,
        gender: s.female ? 'FEMALE' : 'MALE',
        dateOfBirth: d(s.dob),
        classId: cid(c),
        parentName: s.parentName,
        parentPhone: s.parentPhone,
        status: s.status,
        placeOfBirth: s.placeOfBirth ?? 'TP. Hồ Chí Minh',
        ethnicity: 'Kinh',
        address: s.address ?? null,
        previousSchool: s.previousSchool ?? null,
      });
      if (c === '11A3') studentsOf11A3.push({ id: studentId, userId, code, fullName: s.fullName });
    }
  }
  await prisma.user.createMany({ data: studentUsers });
  await prisma.student.createMany({ data: students });
  console.log(`✓ ${students.length} học sinh (11A3: ${studentsOf11A3.length})`);

  const minhAnh = studentsOf11A3.find((s) => s.code === MINH_ANH.code)!;
  const ha = teacherRows.find((t) => t.code === 'GV0412')!;

  // ---------------- Điểm 11A3 – HK1 (chưa có điểm cuối kỳ) ----------------
  const BASE: Record<string, number> = {
    Toán: 8.5,
    'Ngữ văn': 7.8,
    'Tiếng Anh': 8.9,
    'Lịch sử': 8.2,
    'Vật lý': 8.0,
    'Hóa học': 7.4,
    'Sinh học': 8.6,
    'Tin học': 9.3,
    'GDQP-AN': 8.8,
  };
  const grades: Prisma.GradeCreateManyInput[] = [];
  for (const s of SUBJECTS.filter((x) => x.isScored)) {
    const regularColumns = s.weeklyPeriods >= 3 ? 4 : 3;
    const sheet = await prisma.gradeSheet.create({
      data: {
        classId: cid('11A3'),
        subjectId: sid(s.name),
        semesterId: hk1.id,
        teacherId: teacherOf.get('11A3')?.get(s.name) as string,
        regularColumns,
      },
    });
    for (const st of studentsOf11A3) {
      const rr = rng(st.code.split('').reduce((a, ch) => a * 7 + ch.charCodeAt(0), s.code.length));
      const base = (BASE[s.name] ?? 8) + (st.id === minhAnh.id ? 0 : (rr() - 0.6) * 2.5);
      // Điểm ngẫu nhiên quanh mức trung bình, làm tròn 0.25, kẹp trong 0–10
      const g = () => Math.min(10, Math.max(3, Math.round((base + (rr() - 0.5) * 2) * 4) / 4));
      // Cột TX cuối cùng chưa nhập (đang giữa học kỳ)
      for (let col = 1; col < regularColumns; col++) {
        if (s.name === 'Hóa học' && col === 2) continue; // chưa có cột 15' thứ 2
        grades.push({
          gradeSheetId: sheet.id,
          studentId: st.id,
          type: 'REGULAR',
          column: col,
          score: new Prisma.Decimal(g()),
        });
      }
      grades.push({
        gradeSheetId: sheet.id,
        studentId: st.id,
        type: 'MIDTERM',
        column: 1,
        score: new Prisma.Decimal(g()),
      });
    }
  }
  await prisma.grade.createMany({ data: grades });
  console.log(`✓ ${grades.length} điểm của lớp 11A3`);

  // ---------------- Điểm Hóa HK1 các lớp khác của cô Hà (đang nhập dở) ----------------
  const otherGrades: Prisma.GradeCreateManyInput[] = [];
  for (const c of ['10A1', '10A4', '11A5', '12A2']) {
    const sheet = await prisma.gradeSheet.create({
      data: {
        classId: cid(c),
        subjectId: sid('Hóa học'),
        semesterId: hk1.id,
        teacherId: ha.id as string,
        regularColumns: 3,
      },
    });
    const rr = rng(c.split('').reduce((a, ch) => a * 13 + ch.charCodeAt(0), 3));
    const g = () => Math.min(10, Math.max(4, Math.round((7.3 + (rr() - 0.5) * 4) * 4) / 4));
    for (const st of students.filter((x) => x.classId === cid(c))) {
      const push = (type: 'REGULAR' | 'MIDTERM', column: number) =>
        otherGrades.push({
          gradeSheetId: sheet.id,
          studentId: st.id as string,
          type,
          column,
          score: new Prisma.Decimal(g()),
        });
      push('REGULAR', 1);
      if (rr() < 0.85) push('REGULAR', 2);
      push('MIDTERM', 1);
    }
  }
  await prisma.grade.createMany({ data: otherGrades });

  // ---------------- Năm học trước 2025–2026 (lớp 10A3 = học sinh 11A3 hiện tại) ----------------
  // Dùng cho biểu đồ "Kết quả học tập" theo học kỳ ở trang chủ / trang kết quả của học sinh.
  const prevYear = await prisma.schoolYear.create({
    data: {
      name: '2025–2026',
      startDate: d('05/09/2025'),
      endDate: d('31/05/2026'),
      isCurrent: false,
    },
  });
  const prevHk1 = await prisma.semester.create({
    data: {
      schoolYearId: prevYear.id,
      name: 'Học kỳ I',
      order: 1,
      startDate: d('05/09/2025'),
      endDate: d('10/01/2026'),
    },
  });
  const prevHk2 = await prisma.semester.create({
    data: {
      schoolYearId: prevYear.id,
      name: 'Học kỳ II',
      order: 2,
      startDate: d('18/01/2026'),
      endDate: d('25/05/2026'),
    },
  });
  await prisma.period.createMany({
    data: DEFAULT_PERIODS.map((p) => ({
      schoolYearId: prevYear.id,
      number: p.number,
      startTime: p.start,
      endTime: p.end,
      session: p.session,
    })),
  });
  const class10A3Prev = await prisma.class.create({
    data: {
      name: '10A3',
      grade: 10,
      schoolYearId: prevYear.id,
      homeroomTeacherId: ha.id as string,
      room: 'A105',
    },
  });
  const prevGrades: Prisma.GradeCreateManyInput[] = [];
  // Điểm năm trước thấp hơn một chút để biểu đồ thể hiện sự tiến bộ
  for (const [sem, shift] of [
    [prevHk1, -0.4],
    [prevHk2, -0.15],
  ] as const) {
    for (const s of SUBJECTS.filter((x) => x.isScored)) {
      const regularColumns = s.weeklyPeriods >= 3 ? 4 : 3;
      const sheet = await prisma.gradeSheet.create({
        data: {
          classId: class10A3Prev.id,
          subjectId: sid(s.name),
          semesterId: sem.id,
          teacherId: teacherOf.get('11A3')?.get(s.name) as string,
          regularColumns,
          status: 'LOCKED',
          submittedAt: sem.endDate,
          lockedAt: sem.endDate,
        },
      });
      for (const st of studentsOf11A3) {
        const rr = rng(
          st.code
            .split('')
            .reduce((a, ch) => a * 5 + ch.charCodeAt(0), s.code.length + sem.order * 31),
        );
        const base =
          (BASE[s.name] ?? 8) + shift + (st.id === minhAnh.id ? 0.35 : (rr() - 0.6) * 2.5);
        const g = () => Math.min(10, Math.max(3.5, Math.round((base + (rr() - 0.5) * 2) * 4) / 4));
        const push = (type: 'REGULAR' | 'MIDTERM' | 'FINAL', column: number) =>
          prevGrades.push({
            gradeSheetId: sheet.id,
            studentId: st.id,
            type,
            column,
            score: new Prisma.Decimal(g()),
          });
        for (let col = 1; col <= regularColumns; col++) push('REGULAR', col);
        push('MIDTERM', 1);
        push('FINAL', 1);
      }
    }
  }
  await prisma.grade.createMany({ data: prevGrades });

  // Đánh giá rèn luyện + nhận xét GVCN (2 học kỳ năm trước + HK1 hiện tại tạm thời)
  const REMARKS = { TD: 'PASS', HDTN: 'PASS', GDDP: 'PASS' };
  const evaluations: Prisma.StudentEvaluationCreateManyInput[] = [];
  for (const sem of [prevHk1, prevHk2, hk1]) {
    for (const st of studentsOf11A3) {
      const rr = rng(st.code.length * 13 + st.code.charCodeAt(7) * 7 + sem.order);
      const isMinhAnh = st.id === minhAnh.id;
      evaluations.push({
        studentId: st.id,
        semesterId: sem.id,
        conduct: isMinhAnh || rr() < 0.8 ? 'GOOD' : 'FAIR',
        homeroomComment: isMinhAnh
          ? sem.id === hk1.id
            ? 'Em chăm chỉ, có tinh thần trách nhiệm với tập thể. Cần mạnh dạn hơn trong các hoạt động phong trào và chú ý môn Hóa học.'
            : 'Em ngoan, học tập tích cực, hòa đồng với bạn bè. Tiếp tục phát huy.'
          : null,
        remarks: REMARKS,
      });
    }
  }
  await prisma.studentEvaluation.createMany({ data: evaluations });
  console.log(`✓ Năm học 2025–2026: ${prevGrades.length} điểm, ${evaluations.length} đánh giá`);

  // ---------------- Điều chỉnh tiết tuần 30/11 – 05/12 (giống bản mẫu) ----------------
  await prisma.lessonOverride.createMany({
    data: [
      {
        classId: cid('11A3'),
        date: d('30/11/2026'),
        periodNumber: 6,
        status: 'SWAPPED',
        subjectId: sid('Tin học'),
        room: 'Phòng máy B3',
        note: 'Dời từ Thứ 4 (02/12) tiết 6 do thầy Khải đi tập huấn. Lớp trưởng đã nhận thông báo.',
        createdById: admin.id,
      },
      {
        classId: cid('11A3'),
        date: d('02/12/2026'),
        periodNumber: 6,
        status: 'MOVED',
        note: 'Đã dời sang Thứ 2 (30/11) tiết 6.',
        createdById: admin.id,
      },
      {
        classId: cid('11A3'),
        date: d('04/12/2026'),
        periodNumber: 7,
        status: 'MAKEUP',
        subjectId: sid('Hóa học'),
        teacherId: ha.id as string,
        room: 'A201',
        lessonType: 'THEORY',
        note: 'Dạy bù buổi 25/11 (cô Hà nghỉ ốm).',
        createdById: teacherUserId.get('GV0412') ?? null,
      },
    ],
  });

  // ---------------- Ngày nghỉ & sự kiện ----------------
  await prisma.holiday.createMany({
    data: HOLIDAYS.map((h) => ({
      schoolYearId: year.id,
      name: h.name,
      startDate: d(h.start),
      endDate: d(h.end),
      type: h.type,
    })),
  });

  // ---------------- Lịch thi ----------------
  for (const [date, time, subject, title, minutes, room, kind, only11A3] of EXAMS) {
    const sem = d(date) < hk2.startDate ? hk1 : hk2;
    const exam = await prisma.exam.create({
      data: {
        semesterId: sem.id,
        subjectId: sid(subject),
        classId: only11A3 ? cid('11A3') : null,
        grade: only11A3 ? null : 11,
        kind,
        title,
        date: d(date),
        startTime: time,
        durationMinutes: minutes,
        room,
      },
    });
    // Cô Hà coi thi một số buổi cuối kỳ
    if (kind === 'FINAL' && ['Ngữ văn', 'Toán', 'Sinh học'].includes(subject)) {
      await prisma.examProctor.create({
        data: { examId: exam.id, teacherId: ha.id as string, room },
      });
    }
  }

  // ---------------- Chuyên cần + đơn xin nghỉ ----------------
  await prisma.attendance.createMany({
    data: [
      {
        studentId: minhAnh.id,
        classId: cid('11A3'),
        date: d('06/10/2026'),
        status: 'EXCUSED',
        note: 'Ốm, có giấy phụ huynh',
        recordedById: ha.id as string,
      },
      {
        studentId: minhAnh.id,
        classId: cid('11A3'),
        date: d('12/11/2026'),
        status: 'EXCUSED',
        note: 'Bị sốt, có giấy khám',
        recordedById: ha.id as string,
      },
      {
        studentId: minhAnh.id,
        classId: cid('11A3'),
        date: d('13/11/2026'),
        status: 'EXCUSED',
        note: 'Theo đơn ngày 12/11',
        recordedById: ha.id as string,
      },
      {
        studentId: minhAnh.id,
        classId: cid('11A3'),
        date: d('25/11/2026'),
        periodNumber: 1,
        status: 'LATE',
        note: 'Đến lớp 07:12',
        recordedById: ha.id as string,
      },
      // Một vài bạn khác trong lớp vắng (để trang GV có dữ liệu)
      ...studentsOf11A3
        .filter((s) => s.id !== minhAnh.id)
        .slice(0, 6)
        .map((s, i) => ({
          studentId: s.id,
          classId: cid('11A3'),
          date: d(`${String(16 + i).padStart(2, '0')}/11/2026`),
          status: (i % 3 === 0 ? 'UNEXCUSED' : 'EXCUSED') as 'UNEXCUSED' | 'EXCUSED',
          note: i % 3 === 0 ? 'Không có lý do' : 'Có giấy phụ huynh',
          recordedById: ha.id as string,
        })),
    ],
  });
  await prisma.leaveRequest.create({
    data: {
      studentId: minhAnh.id,
      fromDate: d('12/11/2026'),
      toDate: d('13/11/2026'),
      reason: 'Bị sốt, có giấy khám bệnh',
      submittedBy: 'Phụ huynh – Nguyễn Văn Tùng',
      status: 'APPROVED',
      reviewedById: ha.id as string,
      reviewedAt: vnTime('12/11/2026 07:30'),
      createdAt: vnTime('12/11/2026 06:40'),
    },
  });
  const phat = studentsOf11A3.find((s) => s.fullName.endsWith('Phát')) ?? studentsOf11A3[5]!;
  await prisma.leaveRequest.create({
    data: {
      studentId: phat.id,
      fromDate: d('30/11/2026'),
      toDate: d('30/11/2026'),
      reason: 'Cháu bị ốm, xin nghỉ học hôm nay.',
      submittedBy: 'Phụ huynh',
      createdAt: vnTime('30/11/2026 06:15'),
    },
  });

  // ---------------- Nhắc nhở ----------------
  for (const [title, body, type, sender, at, read] of REMINDERS) {
    const senderId = sender === 'admin.phuc' ? admin.id : (teacherUserId.get(sender) as string);
    const createdAt = vnTime(at);
    await prisma.reminder.create({
      data: {
        title,
        body,
        type,
        senderId,
        classId: cid('11A3'),
        createdAt,
        recipients: {
          createMany: {
            data: studentsOf11A3.map((s) => ({
              userId: s.userId,
              readAt: read ? createdAt : null,
            })),
          },
        },
      },
    });
  }

  // ---------------- Sổ liên lạc ----------------
  const haUser = teacherUserId.get('GV0412') as string;
  const baoUser = teacherUserId.get('GV0108') as string;
  await prisma.message.createMany({
    data: [
      {
        senderId: haUser,
        recipientId: minhAnh.userId,
        studentId: minhAnh.id,
        body: 'Chào phụ huynh em Minh Anh, tuần sau lớp có buổi ngoại khóa tại Bảo tàng Lịch sử. Phụ huynh vui lòng xác nhận cho em tham gia.',
        createdAt: vnTime('27/11/2026 16:20'),
        readAt: vnTime('27/11/2026 19:00'),
      },
      {
        senderId: minhAnh.userId,
        recipientId: haUser,
        studentId: minhAnh.id,
        body: 'Dạ gia đình đồng ý cho cháu tham gia ạ. Cảm ơn cô.',
        createdAt: vnTime('27/11/2026 19:05'),
        readAt: vnTime('27/11/2026 19:20'),
      },
      {
        senderId: haUser,
        recipientId: minhAnh.userId,
        studentId: minhAnh.id,
        body: 'Cô đã ghi nhận. Em nhớ mặc đồng phục và có mặt lúc 7:00 nhé.',
        createdAt: vnTime('27/11/2026 19:30'),
      },
      {
        senderId: baoUser,
        recipientId: minhAnh.userId,
        studentId: minhAnh.id,
        body: 'Minh Anh làm bài giữa kỳ tốt (8.75). Thầy đề xuất em tham gia đội tuyển Toán của trường.',
        createdAt: vnTime('25/11/2026 10:12'),
      },
      {
        senderId: admin.id,
        recipientId: minhAnh.userId,
        studentId: minhAnh.id,
        body: 'Nhắc hạn nộp BHYT năm 2027 là 15/12/2026.',
        createdAt: vnTime('22/11/2026 08:00'),
      },
      {
        senderId: phat.userId,
        recipientId: haUser,
        studentId: phat.id,
        body: 'Cô ơi cháu bị ốm, xin cho cháu nghỉ hôm nay ạ.',
        createdAt: vnTime('30/11/2026 06:15'),
      },
      {
        senderId: admin.id,
        recipientId: haUser,
        body: 'Cô Hà gửi lại lịch dạy bù 12A2 giúp em nhé, em đã xếp vào Thứ 6 tiết 7.',
        createdAt: vnTime('28/11/2026 14:02'),
        readAt: vnTime('28/11/2026 15:30'),
      },
      {
        senderId: haUser,
        recipientId: admin.id,
        body: 'Cảm ơn thầy, chị đã xem.',
        createdAt: vnTime('28/11/2026 15:40'),
      },
    ],
  });

  // ---------------- Khảo sát ----------------
  for (const s of SURVEYS) {
    const survey = await prisma.survey.create({
      data: {
        title: s.title,
        description: s.description,
        audience: s.audience,
        questions: s.questions as unknown as Prisma.InputJsonValue,
        startsAt: vnTime('15/11/2026 07:00'),
        endsAt: vnTime(`${s.endsAt} 23:59`),
        createdById: admin.id,
      },
    });
    if (s.title.includes('căng tin')) {
      await prisma.surveyResponse.create({
        data: { surveyId: survey.id, userId: minhAnh.userId, answers: { q1: 4 } },
      });
    }
  }

  // ---------------- Tin tức ----------------
  await prisma.news.createMany({
    data: NEWS.map(([category, title, summary, date], i) => ({
      category,
      title,
      summary,
      content: summary,
      publishedAt: vnTime(`${date} 08:00`),
      authorId: admin.id,
      isPinned: i === 0,
    })),
  });

  // ---------------- Học phí & khoản thu (Minh Anh) ----------------
  await prisma.fee.createMany({
    data: FEES.map(([name, amount, due, status, paid, note]) => ({
      studentId: minhAnh.id,
      schoolYearId: year.id,
      name,
      amount,
      status,
      note,
      dueDate: due ? d(due) : null,
      paidAt: paid ? vnTime(`${paid} 09:00`) : null,
      method: paid ? 'Chuyển khoản' : null,
    })),
  });

  // ---------------- Khóa học ----------------
  await prisma.course.createMany({
    data: [
      {
        schoolYearId: year.id,
        name: 'Khóa 2024–2027',
        description: 'Học sinh khối 12',
        startDate: d('05/09/2024'),
        endDate: d('31/05/2027'),
      },
      {
        schoolYearId: year.id,
        name: 'Khóa 2025–2028',
        description: 'Học sinh khối 11',
        startDate: d('05/09/2025'),
        endDate: d('31/05/2028'),
      },
      {
        schoolYearId: year.id,
        name: 'Khóa 2026–2029',
        description: 'Học sinh khối 10',
        startDate: d('05/09/2026'),
        endDate: d('31/05/2029'),
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'seed',
      detail: 'Khởi tạo dữ liệu mẫu THPT Sao Mai 2026–2027',
    },
  });

  console.log('\n✓ Seed xong. Tài khoản mẫu (mật khẩu: %s):', SAMPLE_PASSWORD);
  console.log('   Học sinh  : HS2025113  (Nguyễn Minh Anh – 11A3)');
  console.log('   Giáo viên : GV0412     (Trần Thu Hà – GVCN 11A3)');
  console.log('   Quản trị  : admin.phuc (Lê Hoàng Phúc)');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
