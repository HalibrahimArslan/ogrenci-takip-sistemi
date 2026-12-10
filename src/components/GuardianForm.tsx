'use client';

import { useActionState, useState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { telefonBicim } from '@/lib/validation';
import { veliKaydet } from '@/lib/actions/student';
import { veliSemasi } from '@/lib/schemas';
import { YAKINLIKLAR, type Veli } from '@/lib/types';
import { SubmitButton } from './SubmitButton';
import { FieldError, TextField, StickyActionBar, Notice, ChipGroup, Card } from './ui';

export function GuardianForm({ studentId, guardian }: { studentId: number; guardian?: Veli }) {
  const [lastResult, action] = useActionState(veliKaydet.bind(null, studentId, guardian?.id ?? null), undefined);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: {
      ad: guardian?.ad ?? '',
      soyad: guardian?.soyad ?? '',
      telefon: guardian ? telefonBicim(guardian.telefon) : '',
      yakinlik: guardian?.yakinlik ?? 'Anne',
      sms: guardian ? !!guardian.sms_alsin : true,
    },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: veliSemasi }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  const [tel, setTel] = useState(telefonBicim(String(fields.telefon.initialValue ?? '')));
  const bagla = form.errors?.[0]?.startsWith('Bu numara ') ? form.errors[0] : undefined;
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <Card className="space-y-4 p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ad" field={fields.ad} maxLength={50} />
          <TextField label="Soyad" field={fields.soyad} maxLength={50} />
        </div>
        <TextField
          label="Cep telefonu"
          field={fields.telefon}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="örn. 05XX XXX XX XX"
          value={tel}
          onChange={(e) => setTel(telefonBicim(e.target.value))}
        />
        <ChipGroup label="Yakınlık" field={fields.yakinlik} options={YAKINLIKLAR.map((y) => ({ label: y, value: y }))} />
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
      {bagla ? <input type="hidden" name="bagla" value="1" form={form.id} /> : null}
      {bagla ? <div id={form.errorId}><Notice tone="warning">{bagla}</Notice></div> : <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>}
      <StickyActionBar>
        <SubmitButton>{bagla ? 'Veliyi bağla' : 'Kaydet'}</SubmitButton>
      </StickyActionBar>
    </form>
  );
}
