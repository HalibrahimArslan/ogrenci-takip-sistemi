'use client';

import { useActionState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { mergeSchool } from '@/lib/actions/school';
import { schoolMergeSchema } from '@/lib/schemas';
import { SubmitButton } from './SubmitButton';
import { Combobox, type ComboboxOption } from './Combobox';
import { FieldError } from './ui';

export function SchoolMergeForm({ schoolId, schoolName, options }: { schoolId: number; schoolName: string; options: ComboboxOption[] }) {
  const [lastResult, action] = useActionState(mergeSchool.bind(null, schoolId), undefined);
  const [form, fields] = useServerForm({
    lastResult,
    onValidate: ({ formData }) => parseWithZod(formData, { schema: schoolMergeSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form
      id={form.id}
      action={action}
      onSubmit={(event) => {
        form.onSubmit(event);
        if (event.defaultPrevented) return;
        const target = options.find((o) => o.value === new FormData(event.currentTarget).get(fields.targetId.name))?.label;
        const question = `Öğrenciler “${target}” okuluna taşınacak ve “${schoolName}” silinecek. Geri alınamaz. Devam edilsin mi?`;
        if (!window.confirm(question)) event.preventDefault();
      }}
      noValidate
    >
      <Combobox label="Birleştirilecek okul" field={fields.targetId} options={options} placeholder="Okul adını yazın" emptyText="Bu adla okul yok" />
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      <SubmitButton className="btn-danger mt-3">Birleştir</SubmitButton>
    </form>
  );
}
