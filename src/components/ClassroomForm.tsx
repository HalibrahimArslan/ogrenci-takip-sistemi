'use client';

import { useActionState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { saveClassroom } from '@/lib/actions/institution';
import { classroomSchema } from '@/lib/schemas';
import { SubmitButton } from './SubmitButton';
import { ChipGroup, FieldError, TextField } from './ui';

export function ClassroomForm({ classroom, teachers }: { classroom?: { id: number; name: string; homeroomTeacherId: number | null }; teachers: { id: number; firstName: string }[] }) {
  const [lastResult, action] = useActionState(saveClassroom.bind(null, classroom?.id ?? null), undefined);
  const [form, fields] = useServerForm({
    lastResult,
    defaultValue: { name: classroom?.name ?? '', teacherId: classroom?.homeroomTeacherId ? String(classroom.homeroomTeacherId) : '' },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: classroomSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <TextField label="Sınıf adı" field={fields.name} placeholder="örn. 7-A" maxLength={20} className="max-w-60" />
      {teachers.length ? (
        <ChipGroup label="Sınıf öğretmeni" field={fields.teacherId} options={[{ label: 'Yok', value: '' }, ...teachers.map((o) => ({ label: o.firstName, value: o.id }))]} />
      ) : (
        <p className="text-sm text-muted">Sınıf öğretmeni atamak için önce Öğretmenler sayfasından hesap açın.</p>
      )}
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      <SubmitButton>{classroom ? 'Güncelle' : 'Sınıf ekle'}</SubmitButton>
    </form>
  );
}
