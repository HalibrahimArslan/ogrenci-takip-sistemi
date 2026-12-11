'use client';

import { useActionState, useState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { formatPhone } from '@/lib/validation';
import { saveGuardian } from '@/lib/actions/student';
import { guardianSchema } from '@/lib/schemas';
import { RELATIONSHIPS, type Guardian } from '@/lib/types';
import { RELATIONSHIP_LABELS } from '@/lib/labels';
import { SubmitButton } from './SubmitButton';
import { FieldError, TextField, StickyActionBar, Notice, ChipGroup, Card } from './ui';

export function GuardianForm({ studentId, guardian }: { studentId: number; guardian?: Guardian }) {
  const [lastResult, action] = useActionState(saveGuardian.bind(null, studentId, guardian?.id ?? null), undefined);
  const [form, fields] = useServerForm({
    lastResult,
    defaultValue: {
      firstName: guardian?.firstName ?? '',
      lastName: guardian?.lastName ?? '',
      phone: guardian ? formatPhone(guardian.phone) : '',
      relationship: guardian?.relationship ?? 'mother',
      sms: guardian ? !!guardian.receivesSms : true,
    },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: guardianSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  const [tel, setTel] = useState(formatPhone(String(fields.phone.initialValue ?? '')));
  const linkGuardian = form.errors?.[0]?.startsWith('Bu numara ') ? form.errors[0] : undefined;
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <Card className="space-y-4 p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ad" field={fields.firstName} maxLength={50} />
          <TextField label="Soyad" field={fields.lastName} maxLength={50} />
        </div>
        <TextField
          label="Cep telefonu"
          field={fields.phone}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="örn. 05XX XXX XX XX"
          value={tel}
          onChange={(e) => setTel(formatPhone(e.target.value))}
        />
        <ChipGroup label="Yakınlık" field={fields.relationship} options={RELATIONSHIPS.map((value) => ({ label: RELATIONSHIP_LABELS[value], value }))} />
        <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block">Bildirim alsın</span>
            <span className="block text-xs text-muted">Devamsızlık, duyuru ve ödev mesajları bu numaraya gider.</span>
          </span>
          <input
            key={fields.sms.key}
            type="checkbox"
            name={fields.sms.name}
            form={fields.sms.formId}
            defaultChecked={!!fields.sms.initialValue}
            className="size-6 accent-primary"
          />
        </label>
      </Card>
      {linkGuardian ? <input type="hidden" name="bagla" value="1" form={form.id} /> : null}
      {linkGuardian ? <div id={form.errorId}><Notice tone="warning">{linkGuardian}</Notice></div> : <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>}
      <StickyActionBar>
        <SubmitButton>{linkGuardian ? 'Veliyi bağla' : 'Kaydet'}</SubmitButton>
      </StickyActionBar>
    </form>
  );
}
