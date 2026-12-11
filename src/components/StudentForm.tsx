'use client';

import { useActionState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { saveStudent } from '@/lib/actions/student';
import { studentSchema } from '@/lib/schemas';
import { PARENT_STATUSES, type Student } from '@/lib/types';
import { PARENT_STATUS_LABELS } from '@/lib/labels';
import { SubmitButton } from './SubmitButton';
import { Combobox } from './Combobox';
import { FieldError, TextField, StickyActionBar, ChipGroup, Card, TextArea } from './ui';

export function StudentForm({
  student,
  classrooms,
  schools,
}: {
  student?: Student;
  classrooms: { id: number; name: string }[];
  schools: { id: number; name: string; studentCount: number }[];
}) {
  const [lastResult, action] = useActionState(saveStudent.bind(null, student?.id ?? null), undefined);
  const [form, fields] = useServerForm({
    lastResult,
    defaultValue: {
      studentNumber: student?.studentNumber ?? '',
      firstName: student?.firstName ?? '',
      lastName: student?.lastName ?? '',
      nationalId: student?.nationalId ?? '',
      schoolId: student?.schoolId ? String(student.schoolId) : '',
      classroomId: student ? String(student.classroomId) : classrooms.length === 1 ? String(classrooms[0].id) : '',
      address: student?.address ?? '',
      parentStatus: student?.parentStatus ?? '',
    },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: studentSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <Card className="space-y-4 p-4">
        <TextField label="Öğrenci no" field={fields.studentNumber} inputMode="numeric" maxLength={6} className="max-w-40" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ad" field={fields.firstName} maxLength={50} />
          <TextField label="Soyad" field={fields.lastName} maxLength={50} />
        </div>
        <TextField label="TC kimlik no" field={fields.nationalId} inputMode="numeric" maxLength={11} autoComplete="off" />
        <Combobox
          label="Gittiği okul"
          field={fields.schoolId}
          createName={fields.newSchool.name}
          error={fields.schoolId.errors?.[0] ?? fields.newSchool.errors?.[0]}
          options={schools.map((s) => ({ value: String(s.id), label: s.name, hint: s.studentCount ? `${s.studentCount} öğrenci` : undefined }))}
          createLabel={(text) => `“${text}” okulunu ekle`}
          placeholder="Okul adını yazın"
          emptyText="Bu adla okul yok"
        />
      </Card>
      <Card className="space-y-4 p-4">
        <ChipGroup label="Sınıf" field={fields.classroomId} options={classrooms.map((s) => ({ label: s.name, value: s.id }))} />
        <ChipGroup label="Anne-baba durumu" field={fields.parentStatus} options={PARENT_STATUSES.map((value) => ({ label: PARENT_STATUS_LABELS[value], value }))} />
        <TextArea
          label="Adres"
          field={fields.address}
          rows={3}
          maxLength={300}
          hint="Sonuna ilçe / il yazın (örn. Çankaya / Ankara). Listelerde yalnızca bu kısım görünür."
        />
      </Card>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      <StickyActionBar>
        <SubmitButton>Kaydet</SubmitButton>
      </StickyActionBar>
    </form>
  );
}
