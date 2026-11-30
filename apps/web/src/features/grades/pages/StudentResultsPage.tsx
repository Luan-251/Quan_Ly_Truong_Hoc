import {
  RATING_LABELS,
  formatDateKey,
  ratingOfAverage,
  type GradeReport,
  type SubjectGradeRow,
  type SubjectYearRow,
} from '@school/shared';
import { useSearchParams } from 'react-router-dom';
import {
  Badge,
  Card,
  ErrorState,
  InfoBox,
  LoadingState,
  Note,
  PageHeader,
  ScoreBars,
  Select,
  StatCard,
  Sub,
  Table,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { errorMessage } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { RATING_COLOR, fmtGrade, fmtScore, scoreTextClass } from '@/lib/score';
import { useMyGradeReport, useMySemesterOptions } from '../hooks';

/** Chip xếp loại một môn theo TB */
function RatingChip({ value }: { value: number | null }) {
  if (value === null) return <span className="text-mut">—</span>;
  const r = ratingOfAverage(value);
  return <Badge color={RATING_COLOR[r]}>{RATING_LABELS[r]}</Badge>;
}

function SemesterTable({ rows }: { rows: SubjectGradeRow[] }) {
  return (
    <Table
      caption="Bảng điểm chi tiết theo môn"
      rows={rows}
      rowKey={(r) => r.subject.id}
      columns={[
        {
          key: 'subject',
          header: 'Môn học',
          render: (r) => (
            <>
              {r.subject.name}
              <Sub>{r.teacherName ?? ''}</Sub>
            </>
          ),
        },
        {
          key: 'tx',
          header: 'Đánh giá thường xuyên',
          render: (r) => (
            <span className="flex flex-wrap gap-1.5">
              {r.regular.map((v, i) => (
                <Badge
                  key={i}
                  color={v === null ? 'mut' : 'pri'}
                  className="num min-w-[38px] justify-center"
                >
                  {fmtGrade(v)}
                </Badge>
              ))}
            </span>
          ),
        },
        {
          key: 'gk',
          header: 'Giữa kỳ',
          align: 'center',
          render: (r) => <span className="num">{fmtGrade(r.midterm)}</span>,
        },
        {
          key: 'ck',
          header: 'Cuối kỳ',
          align: 'center',
          render: (r) => <span className="num">{fmtGrade(r.final)}</span>,
        },
        {
          key: 'tb',
          header: 'TB môn',
          align: 'center',
          render: (r) => (
            <b className={cn('num', scoreTextClass(r.average))}>
              {fmtScore(r.average)}
              {r.provisional && r.average !== null ? '*' : ''}
            </b>
          ),
        },
        { key: 'dg', header: 'Đánh giá', render: (r) => <RatingChip value={r.average} /> },
      ]}
    />
  );
}

function YearTable({ rows }: { rows: SubjectYearRow[] }) {
  return (
    <Table
      caption="Điểm trung bình cả năm theo môn"
      rows={rows}
      rowKey={(r) => r.subject.id}
      columns={[
        { key: 'subject', header: 'Môn học', render: (r) => r.subject.name },
        {
          key: 'hk1',
          header: 'HK1',
          align: 'center',
          render: (r) => <span className="num">{fmtScore(r.hk1)}</span>,
        },
        {
          key: 'hk2',
          header: 'HK2',
          align: 'center',
          render: (r) => <span className="num">{fmtScore(r.hk2)}</span>,
        },
        {
          key: 'year',
          header: 'Cả năm',
          align: 'center',
          render: (r) => <b className="num">{fmtScore(r.year)}</b>,
        },
        { key: 'dg', header: 'Đánh giá', render: (r) => <RatingChip value={r.year} /> },
      ]}
    />
  );
}

function ReportBody({ r }: { r: GradeReport }) {
  const isYear = r.option.kind === 'YEAR';
  const bars = isYear
    ? r.yearRows.map((x) => ({ label: x.subject.shortName, value: x.year }))
    : r.semesterRows.map((x) => ({ label: x.subject.shortName, value: x.average }));
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 min-[1100px]:grid-cols-4">
        <StatCard
          icon="chart"
          tone="green"
          label="Điểm TB các môn"
          value={`${fmtScore(r.average)}${r.provisional ? '*' : ''}`}
        />
        <StatCard
          icon="star"
          tone={r.academic ? RATING_COLOR[r.academic] : 'mut'}
          label="Kết quả học tập"
          value={r.academic ? RATING_LABELS[r.academic] : '—'}
        />
        <StatCard
          icon="shield"
          tone="purple"
          label="Kết quả rèn luyện"
          value={r.conduct ? RATING_LABELS[r.conduct] : '—'}
        />
        <StatCard
          icon="users"
          tone="cyan"
          label="Xếp thứ trong lớp"
          value={r.rank ? `${r.rank.position}/${r.rank.total}` : '—'}
        />
      </div>
      {r.provisional && (
        <InfoBox tone="amber" icon="clock">
          * Học kỳ đang diễn ra: điểm trung bình tạm tính từ đánh giá thường xuyên và giữa kỳ, chưa
          có điểm cuối kỳ.
          {r.officialAfter && ` Kết quả chính thức công bố sau ${formatDateKey(r.officialAfter)}.`}
        </InfoBox>
      )}
      <div className="grid grid-cols-1 gap-5 min-[1100px]:grid-cols-[minmax(0,1fr)_400px]">
        <Card title="Điểm trung bình theo môn">
          <ScoreBars items={bars} />
        </Card>
        <Card title="Môn đánh giá bằng nhận xét">
          <Table
            rows={r.remarks}
            rowKey={(x) => x.subjectName}
            empty="Chưa có đánh giá."
            columns={[
              { key: 'm', header: 'Môn', render: (x) => x.subjectName },
              {
                key: 'k',
                header: 'Kết quả',
                render: (x) => (
                  <Badge color={x.result === 'PASS' ? 'green' : 'red'}>
                    {x.result === 'PASS' ? 'Đạt' : 'Chưa đạt'}
                  </Badge>
                ),
              },
            ]}
          />
          {r.homeroomComment && (
            <Note className="mt-4">
              <div className="text-xs text-mut">
                Nhận xét của GVCN
                {r.homeroomComment.teacherName ? ` · ${r.homeroomComment.teacherName}` : ''}
              </div>
              <div className="mt-1">{r.homeroomComment.text}</div>
            </Note>
          )}
        </Card>
      </div>
      <Card
        fill
        className="md:min-h-[200px]"
        title={isYear ? 'Bảng điểm cả năm' : 'Bảng điểm chi tiết'}
        actions={
          <span className="text-xs text-mut">
            {isYear
              ? 'TB cả năm = (TB HK1 + 2 × TB HK2) ÷ 3'
              : 'Thông tư 22/2021: ĐTB môn = (tổng ĐĐGtx + 2×GK + 3×CK) ÷ (số cột TX + 5)'}
          </span>
        }
      >
        {isYear ? <YearTable rows={r.yearRows} /> : <SemesterTable rows={r.semesterRows} />}
      </Card>
    </>
  );
}

/** Học sinh: Kết quả học tập theo học kỳ / cả năm (xếp loại theo Thông tư 22). */
export function StudentResultsPage() {
  const [params, setParams] = useSearchParams();
  const options = useMySemesterOptions();
  const selected = params.get('hk') ?? options.data?.[0]?.key;
  const report = useMyGradeReport(selected);

  return (
    <>
      <PageHeader
        crumb={crumbOf('STUDENT', 'ket-qua')}
        title="Kết quả học tập"
        actions={
          options.data && (
            <Select
              aria-label="Học kỳ"
              value={selected}
              onChange={(e) => setParams({ hk: e.target.value }, { replace: true })}
              options={options.data.map((o) => ({ value: o.key, label: o.label }))}
            />
          )
        }
      />
      {report.isLoading || options.isLoading ? (
        <LoadingState />
      ) : report.isError || !report.data ? (
        <Card>
          <ErrorState message={errorMessage(report.error)} onRetry={() => void report.refetch()} />
        </Card>
      ) : (
        <ReportBody r={report.data} />
      )}
    </>
  );
}
