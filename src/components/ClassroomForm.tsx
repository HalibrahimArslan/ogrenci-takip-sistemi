'use client';

import { useActionState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { sinifKaydet } from '@/lib/actions/institution';
import { sinifSemasi } from '@/lib/schemas';
import { SubmitButton } from './SubmitButton';
import { ChipGroup, FieldError, TextField } from './ui';

export function ClassroomForm({ classroom, teachers }: { classroom?: { id: number; ad: string; sinif_ogretmeni_id: number | null }; teachers: { id: number; ad: string }[] }) {
  const [lastResult, action] = useActionState(sinifKaydet.bind(null, classroom?.id ?? null), undefined);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: { ad: classroom?.ad ?? '', ogretmen: classroom?.sinif_ogretmeni_id ? String(classroom.sinif_ogretmeni_id) : '' },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: sinifSemasi }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <TextField label="Sınıf adı" field={fields.ad} placeholder="örn. 7-A" maxLength={20} className="max-w-60" />
      {teachers.length ? (
        <ChipGroup label="Sınıf öğretmeni" field={fields.ogretmen} options={[{ label: 'Yok', value: '' }, ...teachers.map((o) => ({ label: o.ad, value: o.id }))]} />
      ) : (
        <p className="text-sm text-muted">Sınıf öğretmeni atamak için önce Öğretmenler sayfasından hesap açın.</p>
      )}
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      <SubmitButton>{classroom ? 'Güncelle' : 'Sınıf ekle'}</SubmitButton>
    </form>
  );
}
