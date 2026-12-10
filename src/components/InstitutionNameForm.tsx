'use client';

import { useActionState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { kurumAdiKaydet } from '@/lib/actions/institution';
import { kurumAdiSemasi } from '@/lib/schemas';
import { SubmitButton } from './SubmitButton';
import { FieldError, Notice, TextField } from './ui';

export function InstitutionNameForm({ name }: { name: string }) {
  const [lastResult, action] = useActionState(kurumAdiKaydet, undefined);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: { kurum: name },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: kurumAdiSemasi }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <TextField label="Kurum adı" field={fields.kurum} hint="Veli mesajlarının sonuna eklenir." />
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      {lastResult?.status === 'success' ? <Notice tone="success">Kaydedildi.</Notice> : null}
      <SubmitButton>Kaydet</SubmitButton>
    </form>
  );
}
