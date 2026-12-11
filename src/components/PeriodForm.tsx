'use client';

import { useActionState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { updatePeriod } from '@/lib/actions/period';
import { periodSchema } from '@/lib/schemas';
import { DateField } from './DateField';
import { SubmitButton } from './SubmitButton';
import { FieldError, Notice, TextField } from './ui';

/** Edits the active period's name and dates. */
export function PeriodForm({ period }: { period: { name: string; startDate: string; endDate: string } }) {
  const [lastResult, action] = useActionState(updatePeriod, undefined);
  const [form, fields] = useServerForm({
    lastResult,
    defaultValue: period,
    onValidate: ({ formData }) => parseWithZod(formData, { schema: periodSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <TextField label="Dönem adı" field={fields.name} placeholder="örn. 2026-2027" maxLength={60} />
      <div className="grid gap-4 sm:grid-cols-2">
        <DateField label="Başlangıç" field={fields.startDate} />
        <DateField label="Bitiş" field={fields.endDate} min={fields.startDate.value} />
      </div>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      {lastResult?.status === 'success' ? <Notice tone="success">Dönem bilgileri kaydedildi.</Notice> : null}
      <SubmitButton>Kaydet</SubmitButton>
    </form>
  );
}
