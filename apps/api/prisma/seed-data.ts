/**
 * Dữ liệu mẫu lấy từ bản mẫu giao diện docs/prototype/index.html.
 * Mọi dữ liệu đều là giả lập, không phải thông tin thật.
 */
import type { LessonType } from '@prisma/client';

export const SCHOOL_NAME = 'Trường THPT Sao Mai';
/** Mật khẩu mẫu cho MỌI tài khoản seed (bắt buộc đổi ở lần đăng nhập đầu). */
export const SAMPLE_PASSWORD = 'saomai2026';

export interface SubjectSeed {
  code: string;
  name: string;
  shortName: string;
  color: string;
  weeklyPeriods: number;
  isScored: boolean;
  defaultLesson: LessonType;
  /** Tổ chuyên môn phụ trách (dùng khi sinh giáo viên mẫu) */
  department?: string;
}

/** Chương trình GDPT 2018 – lớp 11, tổ hợp KHTN (Lý, Hóa, Sinh, Tin). */
export const SUBJECTS: SubjectSeed[] = [
  {
    code: 'TOAN',
    name: 'Toán',
    shortName: 'Toán',
    color: '#2f8cff',
    weeklyPeriods: 4,
    isScored: true,
    defaultLesson: 'THEORY',
    department: 'Toán',
  },
  {
    code: 'NVAN',
    name: 'Ngữ văn',
    shortName: 'Văn',
    color: '#9b7bff',
    weeklyPeriods: 4,
    isScored: true,
    defaultLesson: 'THEORY',
    department: 'Ngữ văn',
  },
  {
    code: 'TA',
    name: 'Tiếng Anh',
    shortName: 'Anh',
    color: '#22c3e6',
    weeklyPeriods: 3,
    isScored: true,
    defaultLesson: 'THEORY',
    department: 'Ngoại ngữ',
  },
  {
    code: 'SU',
    name: 'Lịch sử',
    shortName: 'Sử',
    color: '#d4a373',
    weeklyPeriods: 2,
    isScored: true,
    defaultLesson: 'THEORY',
    department: 'Sử – Địa – GDKT&PL',
  },
  {
    code: 'LY',
    name: 'Vật lý',
    shortName: 'Lý',
    color: '#f06292',
    weeklyPeriods: 2,
    isScored: true,
    defaultLesson: 'THEORY',
    department: 'Vật lý – Công nghệ',
  },
  {
    code: 'HOA',
    name: 'Hóa học',
    shortName: 'Hóa',
    color: '#1ed38a',
    weeklyPeriods: 2,
    isScored: true,
    defaultLesson: 'THEORY',
    department: 'Hóa – Sinh',
  },
  {
    code: 'SINH',
    name: 'Sinh học',
    shortName: 'Sinh',
    color: '#8bc34a',
    weeklyPeriods: 2,
    isScored: true,
    defaultLesson: 'THEORY',
    department: 'Hóa – Sinh',
  },
  {
    code: 'TIN',
    name: 'Tin học',
    shortName: 'Tin',
    color: '#7986cb',
    weeklyPeriods: 2,
    isScored: true,
    defaultLesson: 'PRACTICE',
    department: 'Tin học',
  },
  {
    code: 'QP',
    name: 'GDQP-AN',
    shortName: 'QP-AN',
    color: '#4db6ac',
    weeklyPeriods: 1,
    isScored: true,
    defaultLesson: 'PRACTICE',
    department: 'Thể chất – QP',
  },
  {
    code: 'TD',
    name: 'Giáo dục thể chất',
    shortName: 'GDTC',
    color: '#ff8a65',
    weeklyPeriods: 2,
    isScored: false,
    defaultLesson: 'PRACTICE',
    department: 'Thể chất – QP',
  },
  {
    code: 'HDTN',
    name: 'HĐ trải nghiệm',
    shortName: 'HĐTN',
    color: '#ba68c8',
    weeklyPeriods: 3,
    isScored: false,
    defaultLesson: 'THEORY',
  },
  {
    code: 'GDDP',
    name: 'GD địa phương',
    shortName: 'GDĐP',
    color: '#a1887f',
    weeklyPeriods: 1,
    isScored: false,
    defaultLesson: 'THEORY',
  },
  {
    code: 'CC',
    name: 'Chào cờ',
    shortName: 'Chào cờ',
    color: '#9aa0a6',
    weeklyPeriods: 1,
    isScored: false,
    defaultLesson: 'FLAG_CEREMONY',
  },
  {
    code: 'SHL',
    name: 'Sinh hoạt lớp',
    shortName: 'SHL',
    color: '#9aa0a6',
    weeklyPeriods: 1,
    isScored: false,
    defaultLesson: 'THEORY',
  },
  {
    code: 'CDTOAN',
    name: 'Chuyên đề Toán',
    shortName: 'CĐ Toán',
    color: '#2f8cff',
    weeklyPeriods: 1,
    isScored: false,
    defaultLesson: 'THEORY',
  },
];

export interface TeacherSeed {
  code: string;
  fullName: string;
  female: boolean;
  department: string;
  subject: string;
  classes: string[];
  homeroom: string;
  status: 'ACTIVE' | 'MATERNITY_LEAVE';
}

/** 11 giáo viên có trong bản mẫu (các giáo viên còn lại được sinh tự động). */
export const TEACHERS: TeacherSeed[] = [
  {
    code: 'GV0412',
    fullName: 'Trần Thu Hà',
    female: true,
    department: 'Hóa – Sinh',
    subject: 'Hóa học',
    classes: ['10A1', '10A4', '11A3', '11A5', '12A2'],
    homeroom: '11A3',
    status: 'ACTIVE',
  },
  {
    code: 'GV0108',
    fullName: 'Lê Quốc Bảo',
    female: false,
    department: 'Toán',
    subject: 'Toán',
    classes: ['10A1', '11A3', '11A4', '12A1'],
    homeroom: '10A1',
    status: 'ACTIVE',
  },
  {
    code: 'GV0215',
    fullName: 'Phạm Ngọc Lan',
    female: true,
    department: 'Ngữ văn',
    subject: 'Ngữ văn',
    classes: ['10A4', '11A3', '11A6', '12A3'],
    homeroom: '10A4',
    status: 'ACTIVE',
  },
  {
    code: 'GV0321',
    fullName: 'Đỗ Hải Yến',
    female: true,
    department: 'Ngoại ngữ',
    subject: 'Tiếng Anh',
    classes: ['11A1', '11A3', '12A2', '12A5', '12A6'],
    homeroom: '12A2',
    status: 'ACTIVE',
  },
  {
    code: 'GV0233',
    fullName: 'Huỳnh Văn Sơn',
    female: false,
    department: 'Sử – Địa – GDKT&PL',
    subject: 'Lịch sử',
    classes: ['10A2', '11A3', '11A7', '12A1', '12A4', '12A8'],
    homeroom: '',
    status: 'ACTIVE',
  },
  {
    code: 'GV0347',
    fullName: 'Võ Minh Đức',
    female: false,
    department: 'Vật lý – Công nghệ',
    subject: 'Vật lý',
    classes: ['10A3', '11A3', '11A5', '12A7'],
    homeroom: '11A5',
    status: 'ACTIVE',
  },
  {
    code: 'GV0419',
    fullName: 'Mai Thanh Tâm',
    female: true,
    department: 'Hóa – Sinh',
    subject: 'Sinh học',
    classes: ['10A5', '11A2', '11A3', '12A9'],
    homeroom: '',
    status: 'ACTIVE',
  },
  {
    code: 'GV0502',
    fullName: 'Ngô Văn Khải',
    female: false,
    department: 'Tin học',
    subject: 'Tin học',
    classes: ['10A6', '11A3', '11A8', '12A10'],
    homeroom: '',
    status: 'ACTIVE',
  },
  {
    code: 'GV0611',
    fullName: 'Phạm Văn Lực',
    female: false,
    department: 'Thể chất – QP',
    subject: 'GDQP-AN',
    classes: ['11A1', '11A2', '11A3', '11A4', '11A5', '11A6'],
    homeroom: '',
    status: 'ACTIVE',
  },
  {
    code: 'GV0618',
    fullName: 'Hồ Tấn Lộc',
    female: false,
    department: 'Thể chất – QP',
    subject: 'Giáo dục thể chất',
    classes: ['11A1', '11A3', '11A9', '11A10'],
    homeroom: '',
    status: 'ACTIVE',
  },
  {
    code: 'GV0427',
    fullName: 'Nguyễn Thị Hoa',
    female: true,
    department: 'Hóa – Sinh',
    subject: 'Hóa học',
    classes: ['10A2', '10A3'],
    homeroom: '',
    status: 'MATERNITY_LEAVE',
  },
];

/** 36 lớp: khối 10, 11, 12 × A1..A12 */
export const CLASSES: string[] = ['10', '11', '12'].flatMap((k) =>
  Array.from({ length: 12 }, (_, i) => `${k}A${i + 1}`),
);

/** Phòng chính của 11A3 */
export const ROOM_11A3 = 'A201';

/** Thời khóa biểu chuẩn của 11A3: 6 ngày (Thứ 2 → Thứ 7) × 9 tiết. [môn, phòng] hoặc null. */
type Cell = [string, string] | null;
const R2 = ROOM_11A3;
export const TKB_11A3: Cell[][] = [
  [
    ['Chào cờ', 'Sân trường'],
    ['Toán', R2],
    ['Toán', R2],
    ['Ngữ văn', R2],
    ['Tiếng Anh', 'Lab 2'],
    ['Tin học', 'Phòng máy B3'],
    null,
    null,
    null,
  ],
  [
    ['Vật lý', R2],
    ['Vật lý', R2],
    ['Hóa học', R2],
    ['Sinh học', R2],
    ['Tiếng Anh', R2],
    ['Giáo dục thể chất', 'Nhà đa năng'],
    ['Giáo dục thể chất', 'Nhà đa năng'],
    null,
    null,
  ],
  [
    ['Ngữ văn', R2],
    ['Ngữ văn', R2],
    ['Hóa học', R2],
    ['Toán', R2],
    ['Lịch sử', R2],
    ['Tin học', 'Phòng máy B3'],
    ['HĐ trải nghiệm', R2],
    null,
    null,
  ],
  [
    ['Toán', R2],
    ['Tiếng Anh', R2],
    ['GDQP-AN', 'Sân QP'],
    ['Lịch sử', R2],
    ['Sinh học', R2],
    ['Chuyên đề Toán', R2],
    ['HĐ trải nghiệm', R2],
    null,
    null,
  ],
  [
    ['Ngữ văn', R2],
    ['Hóa học', R2],
    ['GD địa phương', R2],
    ['Toán', R2],
    ['Tin học', 'Phòng máy B3'],
    null,
    null,
    null,
    null,
  ],
  [
    ['Tiếng Anh', R2],
    ['Lịch sử', R2],
    ['HĐ trải nghiệm', R2],
    ['Ngữ văn', R2],
    ['Sinh hoạt lớp', R2],
    null,
    null,
    null,
    null,
  ],
];

/** Phòng học chính của mỗi lớp (giống cách bản mẫu tính). */
export function roomOf(cls: string): string {
  if (cls === '11A3') return ROOM_11A3;
  const n = CLASSES.indexOf(cls);
  const block = cls[1] === '0' ? 'A1' : cls[1] === '1' ? 'A2' : 'B2';
  return block + String((n % 12) + 1).padStart(2, '0');
}

/** TKB các lớp khác: xoay vòng tuần của 11A3 để lớp nào cũng có lịch hợp lý. */
export function timetableOf(cls: string): Cell[][] {
  if (cls === '11A3') return TKB_11A3;
  const n = CLASSES.indexOf(cls);
  const k = (n % 6) + 1;
  const room = roomOf(cls);
  return TKB_11A3.map((_, i) =>
    (TKB_11A3[(i + k) % 6] ?? []).map((c) => (c ? [c[0], c[1] === R2 ? room : c[1]] : null)),
  );
}

const PRACTICE_ROOMS = ['Phòng máy B3', 'Lab 2', 'Nhà đa năng', 'Sân QP'];
export function lessonTypeOf(subject: string, room: string): LessonType {
  if (subject === 'Chào cờ') return 'FLAG_CEREMONY';
  if (PRACTICE_ROOMS.includes(room) || subject === 'Giáo dục thể chất' || subject === 'GDQP-AN') {
    return 'PRACTICE';
  }
  return 'THEORY';
}

// ------------------------------------------------------------------
// Sinh danh sách học sinh (giống thuật toán của bản mẫu, có seed cố định)
// ------------------------------------------------------------------

/** Bộ sinh số ngẫu nhiên có seed: chạy lại luôn ra cùng một dữ liệu. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const HO = [
  'Nguyễn',
  'Trần',
  'Lê',
  'Phạm',
  'Hoàng',
  'Huỳnh',
  'Phan',
  'Vũ',
  'Võ',
  'Đặng',
  'Bùi',
  'Đỗ',
  'Hồ',
  'Ngô',
  'Dương',
  'Lý',
  'Trịnh',
  'Mai',
];
const DEM_NAM = ['Minh', 'Gia', 'Đức', 'Quốc', 'Hữu', 'Thành', 'Anh', 'Hoàng', 'Tuấn', 'Bảo'];
const DEM_NU = ['Thị', 'Ngọc', 'Thảo', 'Khánh', 'Bảo', 'Minh', 'Thu', 'Phương', 'Hải', 'Mỹ'];
const TEN_NAM = [
  'Bảo',
  'Duy',
  'Nam',
  'Phát',
  'Khang',
  'Huy',
  'Long',
  'Khôi',
  'Tùng',
  'Quân',
  'Đạt',
  'Hiếu',
  'Kiệt',
  'Lâm',
  'Phúc',
  'Sơn',
  'Trí',
  'Vinh',
  'Nhân',
  'Tài',
];
const TEN_NU = [
  'Chi',
  'Linh',
  'Ngọc',
  'Anh',
  'Vy',
  'Trang',
  'Hân',
  'My',
  'Nhi',
  'Thư',
  'Hà',
  'Yến',
  'Uyên',
  'Quyên',
  'Lan',
  'Hương',
  'Trâm',
  'Như',
  'Giang',
  'Tiên',
];
export const AVATAR_COLORS = [
  '#3d8bfd',
  '#9b7bff',
  '#1ea67a',
  '#e0533a',
  '#c98a1a',
  '#7a4fe0',
  '#2f6fe0',
  '#d0457b',
  '#2a9d8f',
];

const pick = <T>(arr: T[], r: () => number): T => arr[Math.floor(r() * arr.length)] as T;

export interface StudentSeed {
  fullName: string;
  female: boolean;
  dob: string; // dd/mm/yyyy
  parentName: string;
  parentPhone: string;
  status: 'STUDYING' | 'RESERVED' | 'TRANSFERRED_IN';
  avatarColor: string;
  /** Mã cố định (chỉ dùng cho học sinh có trong bản mẫu) */
  code?: string;
  placeOfBirth?: string;
  address?: string;
  previousSchool?: string;
}

/** Tổ hợp môn lựa chọn của các lớp */
export const COMBINATIONS = [
  'KHTN (Lý–Hóa–Sinh–Tin)',
  'KHXH (Sử–Địa–GDKT&PL–Tin)',
  'Kết hợp (Lý–Hóa–Địa–Tin)',
];

/** Học sinh chính trong bản mẫu. */
export const MINH_ANH: StudentSeed = {
  code: 'HS2025113',
  fullName: 'Nguyễn Minh Anh',
  female: true,
  dob: '14/03/2009',
  parentName: 'Nguyễn Văn Tùng',
  parentPhone: '0903 412 218',
  status: 'STUDYING',
  avatarColor: '#2f6fe0',
  placeOfBirth: 'TP. Hồ Chí Minh',
  address: '128 Lê Văn Sỹ, P. 13, Q. Phú Nhuận',
  previousSchool: 'THCS Ngô Tất Tố',
};

export function rosterOf(cls: string): StudentSeed[] {
  const r = rng(cls.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7));
  const n = 38 + Math.floor(r() * 5);
  const grade = cls.slice(0, 2);
  const birthYear = grade === '10' ? 2010 : grade === '11' ? 2009 : 2008;
  const out: StudentSeed[] = [];
  for (let i = 0; i < n; i++) {
    const female = r() < 0.5;
    const ho = pick(HO, r);
    const dem = pick(female ? DEM_NU : DEM_NAM, r);
    const ten = pick(female ? TEN_NU : TEN_NAM, r);
    const m = 1 + Math.floor(r() * 12);
    const d = 1 + Math.floor(r() * 28);
    const parent = `${pick(HO, r)} ${female ? 'Văn' : 'Thị'} ${pick(female ? TEN_NAM : TEN_NU, r)}`;
    const phone = `09${Math.floor(r() * 9)}${Math.floor(r() * 10)} ${String(Math.floor(r() * 1000)).padStart(3, '0')} ${String(Math.floor(r() * 1000)).padStart(3, '0')}`;
    const st = r() < 0.93 ? 'STUDYING' : r() < 0.5 ? 'RESERVED' : 'TRANSFERRED_IN';
    out.push({
      fullName: `${ho} ${dem} ${ten}`,
      female,
      dob: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${birthYear}`,
      parentName: parent,
      parentPhone: phone,
      status: st,
      avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length] as string,
    });
  }
  // Sắp theo tên (chữ cuối) như sổ điểm
  out.sort((a, b) =>
    (a.fullName.split(' ').pop() ?? '').localeCompare(b.fullName.split(' ').pop() ?? '', 'vi'),
  );
  if (cls === '11A3') out.splice(1, 1, MINH_ANH);
  return out;
}

/** Tên giáo viên sinh tự động cho các lớp chưa có trong bản mẫu. */
export function teacherName(r: () => number): { fullName: string; female: boolean } {
  const female = r() < 0.6;
  return {
    fullName: `${pick(HO, r)} ${pick(female ? DEM_NU : DEM_NAM, r)} ${pick(female ? TEN_NU : TEN_NAM, r)}`,
    female,
  };
}

// ------------------------------------------------------------------
// Dữ liệu liên lạc / lịch
// ------------------------------------------------------------------

export const HOLIDAYS = [
  {
    start: '20/11/2026',
    end: '20/11/2026',
    name: 'Ngày Nhà giáo Việt Nam – học sinh nghỉ',
    type: 'HOLIDAY',
  },
  {
    start: '24/12/2026',
    end: '24/12/2026',
    name: 'Hội diễn văn nghệ Giáng sinh (chiều)',
    type: 'EVENT',
  },
  { start: '01/01/2027', end: '01/01/2027', name: 'Tết Dương lịch', type: 'HOLIDAY' },
  { start: '11/01/2027', end: '17/01/2027', name: 'Nghỉ giữa hai học kỳ', type: 'HOLIDAY' },
  { start: '05/02/2027', end: '21/02/2027', name: 'Nghỉ Tết Nguyên đán Đinh Mùi', type: 'HOLIDAY' },
  { start: '26/04/2027', end: '26/04/2027', name: 'Giỗ Tổ Hùng Vương (nghỉ bù)', type: 'HOLIDAY' },
  { start: '30/04/2027', end: '01/05/2027', name: 'Lễ 30/4 – 1/5', type: 'HOLIDAY' },
] as const;

/** [ngày, giờ, môn, tiêu đề, phút, phòng, loại, chỉ 11A3?] */
export const EXAMS: [
  string,
  string,
  string,
  string,
  number,
  string,
  'QUIZ' | 'MIDTERM' | 'FINAL',
  boolean,
][] = [
  ['02/12/2026', '08:40', 'Hóa học', 'Kiểm tra 15 phút', 15, 'A201', 'QUIZ', true],
  ['04/12/2026', '09:40', 'Toán', 'Kiểm tra 15 phút', 15, 'A201', 'QUIZ', true],
  ['28/12/2026', '07:30', 'Ngữ văn', 'Cuối kỳ I – Tự luận', 90, 'A105', 'FINAL', false],
  ['28/12/2026', '14:00', 'Tiếng Anh', 'Cuối kỳ I – Trắc nghiệm', 60, 'A105', 'FINAL', false],
  ['29/12/2026', '07:30', 'Toán', 'Cuối kỳ I – TN + Tự luận', 90, 'A105', 'FINAL', false],
  ['30/12/2026', '07:30', 'Vật lý', 'Cuối kỳ I – Trắc nghiệm', 45, 'A105', 'FINAL', false],
  ['30/12/2026', '09:00', 'Hóa học', 'Cuối kỳ I – Trắc nghiệm', 45, 'A105', 'FINAL', false],
  ['31/12/2026', '07:30', 'Sinh học', 'Cuối kỳ I – Trắc nghiệm', 45, 'A105', 'FINAL', false],
  ['05/01/2027', '07:30', 'Lịch sử', 'Cuối kỳ I – Tự luận', 45, 'A105', 'FINAL', false],
  ['06/01/2027', '13:30', 'Tin học', 'Cuối kỳ I – Thực hành', 45, 'Phòng máy B3', 'FINAL', false],
  ['23/11/2026', '07:30', 'Toán', 'Giữa kỳ I', 90, 'A201', 'MIDTERM', true],
  ['24/11/2026', '07:30', 'Ngữ văn', 'Giữa kỳ I', 90, 'A201', 'MIDTERM', true],
  ['25/11/2026', '09:40', 'Vật lý', 'Giữa kỳ I', 45, 'A201', 'MIDTERM', true],
  ['26/11/2026', '07:30', 'Hóa học', 'Giữa kỳ I', 45, 'A201', 'MIDTERM', true],
];

/** Nhắc nhở gửi lớp 11A3: [tiêu đề, nội dung, loại, mã người gửi, thời điểm, đã xem] */
export const REMINDERS: [
  string,
  string,
  'EXAM' | 'HOMEWORK' | 'NOTICE',
  string,
  string,
  boolean,
][] = [
  [
    'Kiểm tra 15 phút Hóa học vào Thứ 4, tiết 3',
    'Nội dung: Bài 6–7 (Cân bằng hóa học, hằng số cân bằng). Mang máy tính cầm tay. Không dùng tài liệu.',
    'EXAM',
    'GV0412',
    '29/11/2026 14:00',
    false,
  ],
  [
    'Nộp bài thu hoạch Ngữ văn trước 05/12',
    'Đề: Cảm nhận về nhân vật Chí Phèo. Nộp bản viết tay, tối thiểu 2 trang, cho lớp trưởng gom.',
    'HOMEWORK',
    'GV0215',
    '28/11/2026 09:00',
    false,
  ],
  [
    'Họp phụ huynh cuối học kỳ 1 – 14/12, 8:00',
    'Địa điểm: phòng học 11A3 (A201). Phụ huynh vui lòng xác nhận tham dự qua Sổ liên lạc trước 10/12.',
    'NOTICE',
    'admin.phuc',
    '27/11/2026 08:00',
    false,
  ],
  [
    'Lịch thi cuối kỳ HK1 đã được công bố',
    'Thi tập trung từ 28/12/2026 đến 08/01/2027. Xem chi tiết tại mục Lịch thi.',
    'EXAM',
    'admin.phuc',
    '25/11/2026 10:00',
    true,
  ],
  [
    'Hạn đóng BHYT năm 2027: 15/12',
    'Mức đóng 884.520 đ/năm. Có thể đóng tại văn phòng hoặc chuyển khoản theo hướng dẫn ở mục Học phí.',
    'NOTICE',
    'admin.phuc',
    '22/11/2026 08:00',
    true,
  ],
  [
    'Làm bài tập Toán trang 54, bài 1–6',
    'Chuẩn bị cho tiết chữa bài Thứ 5.',
    'HOMEWORK',
    'GV0108',
    '20/11/2026 16:00',
    true,
  ],
];

/** [chuyên mục, tiêu đề, tóm tắt, ngày đăng] */
export const NEWS: [string, string, string, string][] = [
  [
    'Sự kiện',
    'Hội diễn văn nghệ chào mừng Giáng sinh 24/12',
    'Chiều 24/12 tại hội trường A. Mỗi lớp đăng ký 1 tiết mục với Đoàn trường trước 10/12.',
    '28/11/2026',
  ],
  [
    'Thành tích',
    'Đội tuyển Tin học đạt 2 giải Olympic cấp thành phố',
    'Chúc mừng em Nguyễn Minh Anh (11A3) và Lý Hữu Nam (11A3) đạt giải Ba và Khuyến khích.',
    '26/11/2026',
  ],
  [
    'Học vụ',
    'Công bố lịch thi cuối kỳ I năm học 2026 – 2027',
    'Thi tập trung từ 28/12/2026 đến 08/01/2027. Học sinh xem lịch chi tiết tại mục Lịch thi.',
    '25/11/2026',
  ],
  [
    'Tuyển sinh',
    'Thông tin tuyển sinh lớp 10 năm 2027',
    'Dự kiến tuyển 12 lớp, 3 tổ hợp môn. Ngày hội tư vấn tuyển sinh: 14/03/2027.',
    '20/11/2026',
  ],
  [
    'Sự kiện',
    'Lễ kỷ niệm Ngày Nhà giáo Việt Nam 20/11',
    'Nhà trường tổ chức lễ kỷ niệm và tuyên dương 12 giáo viên tiêu biểu.',
    '20/11/2026',
  ],
  [
    'Thông báo',
    'Bảo trì hệ thống cổng thông tin 06/12',
    'Hệ thống tạm ngưng từ 22:00 đến 23:30 ngày 06/12 để nâng cấp.',
    '18/11/2026',
  ],
];

/** Học phí & khoản thu của Minh Anh: [tên, số tiền, hạn, trạng thái, ngày nộp, ghi chú] */
export const FEES: [
  string,
  number,
  string | null,
  'UNPAID' | 'PAID' | 'EXEMPT',
  string | null,
  string | null,
][] = [
  [
    'Học phí HK1 (THPT công lập)',
    0,
    null,
    'EXEMPT',
    null,
    'Miễn học phí theo quy định từ năm học 2025 – 2026',
  ],
  ['Bảo hiểm y tế năm 2027', 884520, '15/12/2026', 'UNPAID', null, null],
  ['Dạy học tăng cường buổi 2 (HK1)', 1200000, '30/09/2026', 'PAID', '21/09/2026', null],
  ['Nước uống tinh khiết (HK1)', 90000, '30/09/2026', 'PAID', '21/09/2026', null],
  ['Đồng phục thể dục', 250000, '15/09/2026', 'PAID', '08/09/2026', null],
  ['Sổ liên lạc điện tử (năm)', 100000, '15/12/2026', 'UNPAID', null, null],
];

export interface SurveyQuestionSeed {
  id: string;
  text: string;
  type: 'rating' | 'multi' | 'text';
  options?: string[];
}

export const SURVEYS: {
  title: string;
  description: string;
  audience: 'STUDENT' | 'TEACHER' | null;
  endsAt: string;
  questions: SurveyQuestionSeed[];
}[] = [
  {
    title: 'Đánh giá chất lượng dạy học HK1',
    description: 'Phòng đào tạo',
    audience: 'STUDENT',
    endsAt: '10/12/2026',
    questions: [
      { id: 'q1', text: 'Giáo viên giảng bài dễ hiểu', type: 'rating' },
      { id: 'q2', text: 'Bài tập về nhà vừa sức', type: 'rating' },
      {
        id: 'q3',
        text: 'Môn bạn muốn được hỗ trợ thêm',
        type: 'multi',
        options: ['Toán', 'Ngữ văn', 'Tiếng Anh', 'Hóa học', 'Vật lý'],
      },
      { id: 'q4', text: 'Góp ý khác cho nhà trường', type: 'text' },
    ],
  },
  {
    title: 'Đăng ký câu lạc bộ học kỳ 2',
    description: 'Đoàn trường',
    audience: 'STUDENT',
    endsAt: '20/12/2026',
    questions: [
      {
        id: 'q1',
        text: 'Câu lạc bộ muốn tham gia',
        type: 'multi',
        options: ['Robotics', 'Tiếng Anh', 'Bóng rổ', 'Nhiếp ảnh', 'Văn nghệ'],
      },
      {
        id: 'q2',
        text: 'Buổi có thể tham gia',
        type: 'multi',
        options: ['Chiều Thứ 5', 'Chiều Thứ 6', 'Sáng Chủ nhật'],
      },
    ],
  },
  {
    title: 'Khảo sát nhu cầu bồi dưỡng chuyên môn 2027',
    description: 'Ban giám hiệu',
    audience: 'TEACHER',
    endsAt: '15/12/2026',
    questions: [
      {
        id: 'q1',
        text: 'Chủ đề muốn bồi dưỡng',
        type: 'multi',
        options: [
          'Ứng dụng AI trong dạy học',
          'Đánh giá theo năng lực',
          'Kỹ năng tư vấn tâm lý',
          'Chuyển đổi số',
        ],
      },
      { id: 'q2', text: 'Mức độ hài lòng với đợt tập huấn trước', type: 'rating' },
      { id: 'q3', text: 'Đề xuất khác', type: 'text' },
    ],
  },
  {
    title: 'Mức độ hài lòng về căng tin',
    description: 'Văn phòng',
    audience: null,
    endsAt: '20/11/2026',
    questions: [{ id: 'q1', text: 'Bạn hài lòng với chất lượng căng tin', type: 'rating' }],
  },
];
