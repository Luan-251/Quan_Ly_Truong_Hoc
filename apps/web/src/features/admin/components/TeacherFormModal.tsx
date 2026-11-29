import { zodResolver } from '@hookform/resolvers/zod';
import {
  TEACHER_STATUS_LABELS,
  teacherInputSchema,
  type AdminTeacherRow,
  type ClassBrief,
  type SubjectRow,
  type TeacherInput,
} from '@school/shared';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Button, InfoBox, Input, Modal, Select } from '@/components/ui';

type FormValues = z.input<typeof teacherInputSchema>;

export interface TeacherFormResult {
  info: TeacherInput;
  /** Phân công môn chính (chỉ gửi khi có thay đổi) */
  assignment: { subjectId: string; classIds: string[] } | null;
}

interface Props {
  open: boolean;
  teacher: AdminTeacherRow | null;
  classes: ClassBrief[];
  subjects: SubjectRow[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (r: TeacherFormResult) => Promise<void>;
}

/** Hộp thêm / sửa giáo viên + phân công lớp dạy */
export function TeacherFormModal({
  open,
  teacher,
  classes,
  subjects,
  saving,
  onClose,
  onSubmit,
}: Props) {
  const form = useForm<FormValues, unknown, TeacherInput>({
    resolver: zodResolver(teacherInputSchema),
  });
  const [subjectId, setSubjectId] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const subjectCode = subjects.find((s) => s.id === subjectId)?.code;

  useEffect(() => {
    if (!open) return;
    form.reset({
      fullName: teacher?.fullName ?? '',
      gender: teacher?.gender ?? 'FEMALE',
      department: teacher?.department ?? '',
      mainSubjectId: teacher?.mainSubject?.id ?? null,
      weeklyQuota: teacher?.weeklyQuota ?? 17,
      status: teacher?.status ?? 'ACTIVE',
      position: teacher?.position ?? 'Giáo viên',
      qualification: teacher?.qualification ?? '',
      rank: teacher?.rank ?? '',
      email: teacher?.email ?? '',
      phone: teacher?.phone ?? '',
      homeroomClassId: teacher?.homeroomClass?.id ?? null,
    });
    setSubjectId(teacher?.mainSubject?.id ?? subjects.find((s) => s.isScored)?.id ?? '');
  }, [open, teacher, subjects, form]);

  // Các lớp đang dạy môn đã chọn
  useEffect(() => {
    if (!open) return;
    setPicked(
      (teacher?.classes ?? [])
        .filter((c) => subjectCode && c.subjects.includes(subjectCode))
        .map((c) => c.id),
    );
  }, [open, teacher, subjectCode]);

  const e = form.formState.errors;
  const submit = form.handleSubmit(async (info) => {
    const before = (teacher?.classes ?? [])
      .filter((c) => subjectCode && c.subjects.includes(subjectCode))
      .map((c) => c.id)
      .sort()
      .join();
    const changed = before !== [...picked].sort().join();
    await onSubmit({
      info: {
        ...info,
        homeroomClassId: info.homeroomClassId || null,
        mainSubjectId: info.mainSubjectId || null,
      },
      assignment: subjectId && changed ? { subjectId, classIds: picked } : null,
    });
  });

  return (
    <Modal
      open={open}
      wide
      title={teacher ? `Phân công · ${teacher.fullName}` : 'Thêm giáo viên'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button variant="primary" loading={saving} onClick={() => void submit()}>
            {teacher ? 'Lưu phân công' : 'Thêm'}
          </Button>
        </>
      }
    >
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(ev) => void submit(ev)}>
        <Input label="Mã GV" value={teacher?.code ?? 'Tự cấp khi lưu'} readOnly />
        <Input label="Họ và tên" {...form.register('fullName')} error={e.fullName?.message} />
        <Select
          label="Giới tính"
          {...form.register('gender')}
          options={[
            { value: 'FEMALE', label: 'Nữ' },
            { value: 'MALE', label: 'Nam' },
          ]}
        />
        <Input
          label="Tổ chuyên môn"
          {...form.register('department')}
          error={e.department?.message}
        />
        <Select
          label="Môn chính"
          {...form.register('mainSubjectId')}
          options={[
            { value: '', label: '—' },
            ...subjects.map((s) => ({ value: s.id, label: s.name })),
          ]}
        />
        <Input
          label="Định mức (tiết/tuần)"
          type="number"
          inputMode="numeric"
          {...form.register('weeklyQuota')}
          error={e.weeklyQuota?.message}
        />
        <Select
          label="Chủ nhiệm lớp"
          {...form.register('homeroomClassId')}
          options={[
            { value: '', label: 'Không' },
            ...classes.map((c) => ({
              value: c.id,
              label: `${c.name}${c.homeroomTeacher && c.homeroomTeacherId !== teacher?.id ? ` (hiện: ${c.homeroomTeacher})` : ''}`,
            })),
          ]}
        />
        <Select
          label="Trạng thái"
          {...form.register('status')}
          options={Object.entries(TEACHER_STATUS_LABELS).map(([value, label]) => ({
            value,
            label,
          }))}
        />
        <Input label="Email" type="email" {...form.register('email')} error={e.email?.message} />
        <Input label="Điện thoại" inputMode="tel" {...form.register('phone')} />
        <Input label="Chức vụ" {...form.register('position')} />
        <Input label="Hạng chức danh" {...form.register('rank')} />
        <Input
          className="sm:col-span-2"
          label="Trình độ chuyên môn"
          {...form.register('qualification')}
        />
      </form>

      <div className="flex flex-wrap items-end gap-3">
        <div className="text-[11px] font-semibold tracking-wide text-dim">LỚP GIẢNG DẠY MÔN</div>
        <Select
          aria-label="Môn phân công"
          value={subjectId}
          onChange={(ev) => setSubjectId(ev.target.value)}
          options={subjects.map((s) => ({ value: s.id, label: s.name }))}
        />
      </div>
      {[10, 11, 12].map((g) => (
        <div key={g} className="flex flex-wrap gap-1.5">
          {classes
            .filter((c) => c.grade === g)
            .map((c) => (
              <label
                key={c.id}
                className="flex cursor-pointer items-center gap-1.5 rounded-md bg-card2 px-2.5 py-1.5 text-xs"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[var(--pri)]"
                  checked={picked.includes(c.id)}
                  onChange={(ev) =>
                    setPicked((p) =>
                      ev.target.checked ? [...p, c.id] : p.filter((x) => x !== c.id),
                    )
                  }
                />
                {c.name}
              </label>
            ))}
        </div>
      ))}
      <InfoBox tone="amber">
        Chọn lớp: giáo viên này thay giáo viên cũ dạy môn đó ở lớp đó (TKB cập nhật theo). Bỏ chọn:
        môn đó ở lớp đó chưa có giáo viên — cần phân công người khác.
      </InfoBox>
    </Modal>
  );
}
