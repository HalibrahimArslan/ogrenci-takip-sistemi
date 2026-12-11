'use client';

import { useActionState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { saveInstitutionName } from '@/lib/actions/institution';
import { institutionNameSchema } from '@/lib/schemas';
import { SubmitButton } from './SubmitButton';
import { FieldError, Notice, TextField } from './ui';

export function InstitutionNameForm({ name }: { name: string }) {
  const [lastResult, action] = useActionState(saveInstitutionName, undefined);
  const [form, fields] = useServerForm({
    lastResult,
    defaultValue: { institutionName: name },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: institutionNameSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <TextField label="Kurum adı" field={fields.institutionName} hint="Veli mesajlarının sonuna eklenir." />
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      {lastResult?.status === 'success' ? <Notice tone="success">Kaydedildi.</Notice> : null}
      <SubmitButton>Kaydet</SubmitButton>
    </form>
  );
}
