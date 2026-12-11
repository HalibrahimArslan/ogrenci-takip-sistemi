'use client';

import { useActionState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { renameSchool } from '@/lib/actions/school';
import { schoolRenameSchema } from '@/lib/schemas';
import { SubmitButton } from './SubmitButton';
import { FieldError, TextField } from './ui';

export function SchoolRenameForm({ schoolId, name }: { schoolId: number; name: string }) {
  const [lastResult, action] = useActionState(renameSchool.bind(null, schoolId), undefined);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: { name },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: schoolRenameSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} noValidate>
      <div className="flex items-start gap-2">
        <TextField label="Okul adı" field={fields.name} maxLength={100} className="flex-1" />
        <SubmitButton className="mt-7">Kaydet</SubmitButton>
      </div>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      {lastResult?.status === 'success' ? (
        <p role="status" className="mt-1.5 text-[13px] text-muted">
          Kaydedildi.
        </p>
      ) : null}
    </form>
  );
}
