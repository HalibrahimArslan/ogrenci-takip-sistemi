'use client';

import { useActionState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { dersEkle } from '@/lib/actions/institution';
import { dersTanimSemasi } from '@/lib/schemas';
import { SubmitButton } from './SubmitButton';
import { TextField } from './ui';

export function SubjectForm() {
  const [lastResult, action] = useActionState(dersEkle, undefined);
  const [form, fields] = useForm({
    lastResult,
    onValidate: ({ formData }) => parseWithZod(formData, { schema: dersTanimSemasi }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="flex items-start gap-2" noValidate>
      <TextField label="Ders adı" field={fields.ad} placeholder="örn. Matematik" maxLength={40} className="flex-1" />
      <SubmitButton className="mt-7">Ekle</SubmitButton>
    </form>
  );
}
