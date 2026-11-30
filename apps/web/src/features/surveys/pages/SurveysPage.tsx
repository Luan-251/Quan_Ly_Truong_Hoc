import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Role, SurveyAnswerInput, SurveyItem } from '@school/shared';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Icon,
  LoadingState,
  Modal,
  PageHeader,
  toast,
  ScrollArea,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { api, errorMessage } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';

type Answers = SurveyAnswerInput['answers'];
const RATING_HINT = ['Rất không đồng ý', 'Không đồng ý', 'Bình thường', 'Đồng ý', 'Rất đồng ý'];

/** Hộp làm khảo sát */
function SurveyModal({ survey, onClose }: { survey: SurveyItem | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [answers, setAnswers] = useState<Answers>({});
  const submit = useMutation({
    mutationFn: (a: Answers) => api.post(`/surveys/${survey?.id}/responses`, { answers: a }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surveys'] }),
  });
  if (!survey) return null;
  const set = (id: string, v: Answers[string]) => setAnswers((a) => ({ ...a, [id]: v }));
  const send = async () => {
    try {
      await submit.mutateAsync(answers);
      toast('Cảm ơn bạn đã tham gia khảo sát');
      setAnswers({});
      onClose();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };
  return (
    <Modal
      open
      wide
      title={survey.title}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Để sau</Button>
          <Button
            variant="primary"
            icon="send"
            loading={submit.isPending}
            onClick={() => void send()}
          >
            Gửi khảo sát
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-[18px]">
        {survey.questions.map((q, i) => (
          <fieldset key={q.id} className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-2 font-semibold">
              {i + 1}. {q.text}
            </legend>
            {q.type === 'rating' && (
              <>
                <div
                  role="radiogroup"
                  aria-label={q.text}
                  className="inline-flex gap-0.5 self-start rounded-[7px] border border-line bg-card p-[3px]"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={answers[q.id] === n}
                      title={RATING_HINT[n - 1]}
                      onClick={() => set(q.id, n)}
                      className={cn(
                        'rounded-[5px] px-3 py-1.5 text-[13px] font-semibold',
                        answers[q.id] === n ? 'bg-pri text-white' : 'text-mut hover:text-txt',
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="text-xs text-dim">1 = Rất không đồng ý · 5 = Rất đồng ý</div>
              </>
            )}
            {(q.type === 'multi' || q.type === 'single') && (
              <div className="flex flex-wrap gap-2.5">
                {(q.options ?? []).map((o) => {
                  const cur = answers[q.id];
                  const checked =
                    q.type === 'multi' ? Array.isArray(cur) && cur.includes(o) : cur === o;
                  return (
                    <label
                      key={o}
                      className="flex items-center gap-1.5 rounded-md bg-card2 px-2.5 py-1.5 text-xs"
                    >
                      <input
                        type={q.type === 'multi' ? 'checkbox' : 'radio'}
                        name={q.id}
                        className="h-4 w-4 accent-[var(--pri)]"
                        checked={checked}
                        onChange={(e) => {
                          if (q.type === 'single') return set(q.id, o);
                          const prev = Array.isArray(cur) ? cur : [];
                          set(q.id, e.target.checked ? [...prev, o] : prev.filter((x) => x !== o));
                        }}
                      />
                      {o}
                    </label>
                  );
                })}
              </div>
            )}
            {q.type === 'text' && (
              <textarea
                aria-label={q.text}
                rows={3}
                className="input min-h-[84px] resize-y"
                placeholder="Câu trả lời của bạn"
                value={typeof answers[q.id] === 'string' ? (answers[q.id] as string) : ''}
                onChange={(e) => set(q.id, e.target.value)}
              />
            )}
          </fieldset>
        ))}
      </div>
    </Modal>
  );
}

/** Khảo sát (dùng chung học sinh / giáo viên) */
export function SurveysPage({ role }: { role: Role }) {
  const q = useQuery({
    queryKey: ['surveys', 'me'],
    queryFn: () => api.get<SurveyItem[]>('/surveys/me').then((r) => r.data),
  });
  const [doing, setDoing] = useState<SurveyItem | null>(null);
  const list = q.data ?? [];
  return (
    <>
      <PageHeader crumb={crumbOf(role, 'khao-sat')} title="Khảo sát" />
      {q.isLoading ? (
        <LoadingState />
      ) : q.isError ? (
        <Card>
          <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
        </Card>
      ) : list.length === 0 ? (
        <Card>
          <EmptyState icon="survey" title="Chưa có khảo sát nào" />
        </Card>
      ) : (
        <ScrollArea
          fill
          className="grid grid-cols-1 content-start gap-5 md:grid-cols-2 min-[1100px]:grid-cols-3"
        >
          {list.map((s) => {
            const state = s.answered ? 'done' : s.closed ? 'closed' : 'open';
            return (
              <Card key={s.id} className="flex flex-col gap-3">
                <div className="flex items-center">
                  <span
                    className="grid h-[34px] w-[34px] place-items-center rounded-lg"
                    style={{
                      color: `var(--${state === 'open' ? 'pri' : 'green'})`,
                      background: `color-mix(in srgb, var(--${state === 'open' ? 'pri' : 'green'}) 15%, transparent)`,
                    }}
                  >
                    <Icon name="survey" size={18} />
                  </span>
                  <div className="flex-1" />
                  <Badge color={state === 'open' ? 'amber' : state === 'done' ? 'green' : 'mut'}>
                    {state === 'open'
                      ? 'Chưa làm'
                      : state === 'done'
                        ? 'Đã hoàn thành'
                        : 'Đã hết hạn'}
                  </Badge>
                </div>
                <div className="text-base font-semibold">{s.title}</div>
                <div className="text-xs text-mut">
                  {s.creatorName} · Hạn: {formatDate(s.endsAt)}
                  {s.questions.length ? ` · ${s.questions.length} câu` : ''}
                </div>
                <div className="mt-auto">
                  {state === 'open' ? (
                    <Button variant="primary" onClick={() => setDoing(s)}>
                      Làm khảo sát
                    </Button>
                  ) : (
                    <Button disabled>{state === 'done' ? 'Đã gửi' : 'Đã đóng'}</Button>
                  )}
                </div>
              </Card>
            );
          })}
        </ScrollArea>
      )}
      <SurveyModal survey={doing} onClose={() => setDoing(null)} />
    </>
  );
}
