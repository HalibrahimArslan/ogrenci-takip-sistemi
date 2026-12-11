'use client';

import { useActionState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { addSubject } from '@/lib/actions/institution';
import { subjectSchema } from '@/lib/schemas';
import { SubmitButton } from './SubmitButton';
import { TextField } from './ui';

export function SubjectForm() {
  const [lastResult, action] = useActionState(addSubject, undefined);
  const [form, fields] = useServerForm({
    successMessage: 'Ders eklendi.',
    lastResult,
    onValidate: ({ formData }) => parseWithZod(formData, { schema: subjectSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="flex items-start gap-2" noValidate>
      <TextField label="Ders adı" field={fields.name} placeholder="örn. Matematik" maxLength={40} className="flex-1" />
      <SubmitButton className="mt-7">Ekle</SubmitButton>
    </form>
  );
}
