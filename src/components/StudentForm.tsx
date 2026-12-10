'use client';

import { useActionState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { ogrenciKaydet } from '@/lib/actions/student';
import { ogrenciSemasi } from '@/lib/schemas';
import { ANNE_BABA_DURUMLARI, type Ogrenci } from '@/lib/types';
import { SubmitButton } from './SubmitButton';
import { FieldError, TextField, StickyActionBar, ChipGroup, Card, TextArea } from './ui';

export function StudentForm({ student, classrooms }: { student?: Ogrenci; classrooms: { id: number; ad: string }[] }) {
  const [lastResult, action] = useActionState(ogrenciKaydet.bind(null, student?.id ?? null), undefined);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: {
      okul_no: student?.okul_no ?? '',
      ad: student?.ad ?? '',
      soyad: student?.soyad ?? '',
      tc: student?.tc ?? '',
      okul: student?.okul ?? '',
      sinif_id: student ? String(student.sinif_id) : classrooms.length === 1 ? String(classrooms[0].id) : '',
      adres: student?.adres ?? '',
      anne_baba_durumu: student?.anne_baba_durumu ?? '',
    },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: ogrenciSemasi }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <Card className="space-y-4 p-4">
        <TextField label="Öğrenci no" field={fields.okul_no} inputMode="numeric" maxLength={6} className="max-w-40" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ad" field={fields.ad} maxLength={50} />
          <TextField label="Soyad" field={fields.soyad} maxLength={50} />
        </div>
        <TextField label="TC kimlik no" field={fields.tc} inputMode="numeric" maxLength={11} autoComplete="off" />
        <TextField label="Gittiği okul" field={fields.okul} placeholder="örn. Atatürk Ortaokulu" maxLength={100} />
      </Card>
      <Card className="space-y-4 p-4">
        <ChipGroup label="Sınıf" field={fields.sinif_id} options={classrooms.map((s) => ({ label: s.ad, value: s.id }))} />
        <ChipGroup label="Anne-baba durumu" field={fields.anne_baba_durumu} options={ANNE_BABA_DURUMLARI.map((x) => ({ label: x, value: x }))} />
        <TextArea
          label="Adres"
          field={fields.adres}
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
