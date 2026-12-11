'use client';

import { useActionState, useEffect } from 'react';
import { toast } from 'sonner';
import type { SubmissionResult } from '@conform-to/react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { renameSchool } from '@/lib/actions/school';
import { schoolRenameSchema } from '@/lib/schemas';
import { SubmitButton } from './SubmitButton';
import { FieldError, TextField } from './ui';

/**
 * The action state lives here so the success toast fires once per rename; the Conform form below is keyed by the
 * saved name, because Conform keeps its first defaultValue and would otherwise put the old spelling back into the field.
 */
export function SchoolRenameForm({ schoolId, name }: { schoolId: number; name: string }) {
  const [lastResult, action] = useActionState(renameSchool.bind(null, schoolId), undefined);
  useEffect(() => {
    if (lastResult?.status === 'success') toast.success('Okul adı kaydedildi.');
  }, [lastResult]);
  return <RenameFields key={name} name={name} action={action} lastResult={lastResult} />;
}

function RenameFields({ name, action, lastResult }: { name: string; action: (formData: FormData) => void; lastResult: SubmissionResult<string[]> | undefined }) {
  const [form, fields] = useServerForm({
    // On success the reply carries the typed text; the field should show the saved spelling (`name`) instead.
    lastResult: lastResult?.status === 'success' ? undefined : lastResult,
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
    </form>
  );
}
