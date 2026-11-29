import { RATING_LABELS, formatDateKey } from '@school/shared';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Card,
  Donut,
  ErrorState,
  Icon,
  KeyValue,
  LoadingState,
  ScoreBars,
  Select,
  Sub,
  Table,
} from '@/components/ui';
import { menuPath } from '@/app/menu';
import { useMyGradeReport, useMySemesterOptions } from '@/features/grades/hooks';
import { useStudentProfile } from '@/features/profile/hooks';
import { errorMessage } from '@/lib/api-client';
import { RATING_COLOR, fmtScore } from '@/lib/score';
import { useStudentDashboard } from '../hooks';

const p = (key: string) => menuPath('STUDENT', key);

const TILES: [string, string, string][] = [
  ['thoi-khoa-bieu', 'Thời khóa biểu', 'cal'],
  ['ket-qua', 'Kết quả học tập', 'chart'],
  ['lich-thi', 'Lịch thi', 'exam'],
  ['chuyen-can', 'Chuyên cần', 'att'],
  ['ho-so', 'Hồ sơ cá nhân', 'id'],
  ['hoc-phi', 'Học phí', 'dollar'],
  ['so-lien-lac', 'Sổ liên lạc', 'msg'],
  ['nhac-nho', 'Nhắc nhở', 'bell'],
  ['khao-sat', 'Khảo sát', 'survey'],
];

/** Thẻ số liệu nhanh có nền màu (Lịch học / Lịch thi trong tuần) */
function QuickCard({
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

/** Thẻ biểu đồ kết quả học tập theo học kỳ (chọn được học kỳ, gồm các năm trước) */
function ResultsCard() {
  const options = useMySemesterOptions();
  const semesters = (options.data ?? []).filter((o) => o.kind === 'SEMESTER');
  const [key, setKey] = useState<string | undefined>();
  const selected = key ?? semesters[0]?.key;
  const report = useMyGradeReport(selected);
  const r = report.data;
  return (
    <Card
      title="Kết quả học tập"
      actions={
        semesters.length > 0 && (
          <Select
            aria-label="Học kỳ"
            value={selected}
            onChange={(e) => setKey(e.target.value)}
            options={semesters.map((o) => ({ value: o.key, label: o.label }))}
          />
        )
      }
    >
      {report.isLoading ? (
        <LoadingState />
      ) : !r ? (
        <ErrorState message={errorMessage(report.error)} onRetry={() => void report.refetch()} />
      ) : (
        <>
          <div className="mb-1 flex flex-wrap gap-2">
            <Badge color="green">
              ĐTB học kỳ{r.provisional ? ' (tạm tính)' : ''}: {fmtScore(r.average)}
            </Badge>
            {r.academic && (
              <Badge color={RATING_COLOR[r.academic]}>Học tập: {RATING_LABELS[r.academic]}</Badge>
            )}
            {r.conduct && <Badge color="purple">Rèn luyện: {RATING_LABELS[r.conduct]}</Badge>}
          </div>
          <ScoreBars
            items={r.semesterRows.map((x) => ({ label: x.subject.shortName, value: x.average }))}
          />
        </>
      )}
    </Card>
  );
}

/**
 * Trang chủ học sinh: thông tin cá nhân, nhắc nhở chưa xem, số tiết / buổi thi trong tuần,
 * lối tắt, biểu đồ kết quả theo học kỳ, tiến độ năm học, môn đang học.
 * (Không có "Lịch học hôm nay" và "Nhắc nhở gần đây" theo yêu cầu.)
 */
export function StudentHomePage() {
  const profile = useStudentProfile();
  const dash = useStudentDashboard();

  if (profile.isLoading || dash.isLoading) return <LoadingState />;
  if (!profile.data || !dash.data)
    return (
      <Card>
        <ErrorState
          message={errorMessage(profile.error ?? dash.error)}
          onRetry={() => {
            void profile.refetch();
            void dash.refetch();
          }}
        />
      </Card>
    );

  const s = profile.data;
  const d = dash.data;
  const col1: [string, string][] = [
    ['Mã học sinh', s.code],
    ['Họ tên', s.fullName],
    ['Giới tính', s.gender === 'FEMALE' ? 'Nữ' : 'Nam'],
    ['Ngày sinh', formatDateKey(s.dateOfBirth)],
    ['Nơi sinh', s.placeOfBirth ?? '—'],
  ];
  const col2: [string, string][] = [
    ['Lớp', s.class.name],
    ['Niên khóa', s.cohort],
    ['Tổ hợp', s.class.combination ?? '—'],
    ['GV chủ nhiệm', s.class.homeroomTeacher ?? '—'],
    ['Phụ huynh', s.parentName ?? '—'],
  ];

  return (
    <>
      <div className="grid gap-5 min-[1100px]:grid-cols-[minmax(0,1fr)_400px]">
        <Card title="Thông tin học sinh">
          <div className="flex flex-wrap items-start gap-10">
            <div className="flex flex-col items-center gap-2.5">
              <Avatar name={s.fullName} color={s.avatarColor} size={120} />
              <Link to={p('ho-so')} className="text-xs text-pri">
                Xem chi tiết
              </Link>
            </div>
            {[col1, col2].map((col, i) => (
              <div key={i} className="flex min-w-[220px] flex-1 flex-col gap-3 pt-2">
                {col.map(([k, v]) => (
                  <KeyValue key={k} label={k} value={v} />
                ))}
              </div>
            ))}
          </div>
        </Card>
        <div className="flex flex-col gap-5">
          <section className="flex items-center rounded-[10px] border border-line bg-card px-5 py-4">
            <div className="flex-1">
              <div>Nhắc nhở mới, chưa xem</div>
              <div className="num text-[40px] font-semibold leading-tight">{d.unreadReminders}</div>
              <Link to={p('nhac-nho')} className="text-xs text-pri">
                Xem chi tiết
              </Link>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-full border border-line2">
              <Icon name="bell" size={18} />
            </span>
          </section>
          <div className="grid grid-cols-2 gap-4">
            <QuickCard
              to={p('thoi-khoa-bieu')}
              tone="cyan"
              label="Lịch học trong tuần"
              value={d.lessonsThisWeek}
              unit="tiết"
            />
            <QuickCard
              to={p('lich-thi')}
              tone="amber"
              label="Lịch thi trong tuần"
              value={d.examsThisWeek}
              unit="buổi"
            />
          </div>
        </div>
      </div>

      <nav
        aria-label="Lối tắt"
        className="grid gap-3.5"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))' }}
      >
        {TILES.map(([key, label, icon]) => (
          <Link
            key={key}
            to={p(key)}
            className="relative flex flex-col items-center gap-3 rounded-lg border border-transparent bg-card px-2.5 pb-[18px] pt-[22px] text-center text-[13px] text-txt no-underline hover:border-line2 hover:bg-card2"
          >
            <span className="text-pri">
              <Icon name={icon} size={34} />
            </span>
            {label}
            {key === 'nhac-nho' && d.unreadReminders > 0 && (
              <span className="absolute right-3 top-3 grid h-4 min-w-4 place-items-center rounded-full bg-red px-1 text-[10px] font-bold text-white">
                {d.unreadReminders}
              </span>
            )}
          </Link>
        ))}
      </nav>

      <div className="grid gap-5 md:grid-cols-2 min-[1100px]:grid-cols-[minmax(0,1.3fr)_320px_minmax(0,1fr)]">
        <ResultsCard />
        <Card title="Tiến độ năm học">
          <Donut
            value={d.schoolWeek / d.totalWeeks}
            big={`${d.schoolWeek}/${d.totalWeeks}`}
            sub="tuần học"
          />
          <div className="mt-[18px] flex flex-col gap-2.5">
            {(
              [
                [
                  d.semester?.name ?? 'Học kỳ',
                  d.semester ? `${d.semester.week}/${d.semester.totalWeeks} tuần` : 'Nghỉ',
                  'green',
                ],
                ['Chuyên cần', `${(d.attendanceRate * 100).toFixed(1)}%`, 'pri'],
                ['Vắng có phép', `${d.excusedSessions} buổi`, 'amber'],
              ] as const
            ).map(([a, b, c]) => (
              <div key={a} className="flex items-center gap-2.5">
                <i className="h-2 w-2 rounded-full" style={{ background: `var(--${c})` }} />
                <span className="flex-1 text-mut">{a}</span>
                <b className="num">{b}</b>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Môn đang học">
          <Table
            rows={d.subjects.slice(0, 7)}
            rowKey={(x) => x.subject.id}
            columns={[
              {
                key: 's',
                header: 'Môn học / Giáo viên',
                render: (x) => (
                  <>
                    <span className="text-xs text-pri">
                      {x.subject.code}-{x.className}
                    </span>
                    <div>{x.subject.name}</div>
                    <Sub>{x.teacherName ?? '—'}</Sub>
                  </>
                ),
              },
              {
                key: 'n',
                header: 'Tiết/tuần',
                align: 'right',
                render: (x) => <span className="num">{x.weeklyPeriods}</span>,
              },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
