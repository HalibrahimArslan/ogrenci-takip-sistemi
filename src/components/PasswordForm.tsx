'use client';

import { useActionState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { sifreDegistir } from '@/lib/actions/session';
import { sifreDegistirmeSemasi } from '@/lib/schemas';
import { SubmitButton } from './SubmitButton';
import { FieldError, Notice, TextField } from './ui';

export function PasswordForm() {
  const [lastResult, action] = useActionState(sifreDegistir, undefined);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: { eski: '', yeni: '', tekrar: '' },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: sifreDegistirmeSemasi }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <TextField label="Mevcut şifre" field={fields.eski} type="password" autoComplete="current-password" />
      <TextField label="Yeni şifre" field={fields.yeni} type="password" autoComplete="new-password" hint="En az 8 karakter" />
      <TextField label="Yeni şifre (tekrar)" field={fields.tekrar} type="password" autoComplete="new-password" />
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      {lastResult?.initialValue === null ? <Notice tone="success">Şifreniz değiştirildi.</Notice> : null}
      <SubmitButton>Şifreyi değiştir</SubmitButton>
    </form>
  );
}
