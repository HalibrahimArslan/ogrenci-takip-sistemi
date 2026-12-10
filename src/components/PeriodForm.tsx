'use client';

import { useActionState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { donemGuncelle } from '@/lib/actions/period';
import { donemSemasi } from '@/lib/schemas';
import { DateField } from './DateField';
import { SubmitButton } from './SubmitButton';
import { FieldError, Notice, TextField } from './ui';

/** Edits the active period's name and dates. */
export function PeriodForm({ period }: { period: { ad: string; baslangic: string; bitis: string } }) {
  const [lastResult, action] = useActionState(donemGuncelle, undefined);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: period,
    onValidate: ({ formData }) => parseWithZod(formData, { schema: donemSemasi }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <TextField label="Dönem adı" field={fields.ad} placeholder="örn. 2026-2027" maxLength={60} />
      <div className="grid gap-4 sm:grid-cols-2">
        <DateField label="Başlangıç" field={fields.baslangic} />
        <DateField label="Bitiş" field={fields.bitis} min={fields.baslangic.value} />
      </div>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      {lastResult?.status === 'success' ? <Notice tone="success">Dönem bilgileri kaydedildi.</Notice> : null}
      <SubmitButton>Kaydet</SubmitButton>
    </form>
  );
}
