import { zodResolver } from '@hookform/resolvers/zod';
import {
  STUDENT_STATUS_LABELS,
  studentInputSchema,
  type AdminStudentRow,
  type ClassBrief,
  type StudentInput,
} from '@school/shared';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Button, DatePicker, InfoBox, Input, Modal, Select } from '@/components/ui';

type FormValues = z.input<typeof studentInputSchema>;

interface Props {
  open: boolean;
  student: AdminStudentRow | null;
  defaultClassId?: string;
  classes: ClassBrief[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (v: StudentInput) => Promise<void>;
  onDelete?: () => void;
}

const empty = (classId = ''): FormValues => ({
  fullName: '',
  gender: 'FEMALE',
  dateOfBirth: '',
  classId,
  parentName: '',
  parentPhone: '',
  address: '',
  placeOfBirth: '',
  ethnicity: 'Kinh',
  previousSchool: '',
  status: 'STUDYING',
});

/** Hộp thêm / sửa hồ sơ học sinh (quản trị) */
export function StudentFormModal({
  open,
  student,
  defaultClassId,
  classes,
  saving,
  onClose,
  onSubmit,
  onDelete,
}: Props) {
  const form = useForm<FormValues, unknown, StudentInput>({
    resolver: zodResolver(studentInputSchema),
    defaultValues: empty(defaultClassId),
  });
  useEffect(() => {
    if (!open) return;
    form.reset(
      student
        ? {
            fullName: student.fullName,
            gender: student.gender,
            dateOfBirth: student.dateOfBirth,
            classId: student.classId,
            parentName: student.parentName ?? '',
            parentPhone: student.parentPhone ?? '',
            address: student.address ?? '',
            placeOfBirth: student.placeOfBirth ?? '',
            ethnicity: student.ethnicity ?? '',
            previousSchool: student.previousSchool ?? '',
            status: student.status,
          }
        : empty(defaultClassId),
    );
  }, [open, student, defaultClassId, form]);
  const e = form.formState.errors;
  const submit = form.handleSubmit(onSubmit);

  return (
    <Modal
      open={open}
      wide
      title={student ? `Sửa hồ sơ · ${student.fullName}` : 'Thêm học sinh'}
      onClose={onClose}
      footer={
        <>
          {student && onDelete && (
            <Button variant="danger" icon="trash" onClick={onDelete} className="mr-auto">
              Xóa hồ sơ
            </Button>
          )}
          <Button onClick={onClose}>Hủy</Button>
          <Button variant="primary" loading={saving} onClick={() => void submit()}>
            {student ? 'Lưu thay đổi' : 'Thêm'}
          </Button>
        </>
      }
    >
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(ev) => void submit(ev)}>
        <Input label="Mã học sinh" value={student?.code ?? 'Tự cấp khi lưu'} readOnly />
        <Select
          label="Lớp"
          {...form.register('classId')}
          error={e.classId?.message}
          options={[
            ...(form.getValues('classId') ? [] : [{ value: '', label: '— Chọn lớp —' }]),
            ...classes.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <Input
          className="sm:col-span-2"
          label="Họ và tên"
          {...form.register('fullName')}
          error={e.fullName?.message}
        />
        <Controller
          control={form.control}
          name="dateOfBirth"
          render={({ field }) => (
            <DatePicker
              label="Ngày sinh"
              value={field.value}
              onChange={field.onChange}
              error={e.dateOfBirth?.message}
            />
          )}
        />
        <Select
          label="Giới tính"
          {...form.register('gender')}
          options={[
            { value: 'FEMALE', label: 'Nữ' },
            { value: 'MALE', label: 'Nam' },
          ]}
        />
        <Input label="Phụ huynh" {...form.register('parentName')} error={e.parentName?.message} />
        <Input
          label="Điện thoại phụ huynh"
          inputMode="tel"
          {...form.register('parentPhone')}
          error={e.parentPhone?.message}
        />
        <Input label="Nơi sinh" {...form.register('placeOfBirth')} />
        <Input label="Dân tộc" {...form.register('ethnicity')} />
        <Input className="sm:col-span-2" label="Địa chỉ" {...form.register('address')} />
        <Input label="Trường THCS" {...form.register('previousSchool')} />
        <Select
          label="Trạng thái"
          {...form.register('status')}
          options={Object.entries(STUDENT_STATUS_LABELS).map(([value, label]) => ({
            value,
            label,
          }))}
        />
      </form>
      <InfoBox tone="amber" icon="lock">
        Mã học sinh do hệ thống cấp, không sửa được. Tài khoản mới có mật khẩu tạm, học sinh bắt
        buộc đổi ở lần đăng nhập đầu. Mọi thay đổi được ghi vào nhật ký.
      </InfoBox>
    </Modal>
  );
}
