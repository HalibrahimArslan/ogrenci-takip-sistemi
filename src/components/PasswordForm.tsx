'use client';

import { useActionState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { changePassword } from '@/lib/actions/session';
import { passwordChangeSchema } from '@/lib/schemas';
import { SubmitButton } from './SubmitButton';
import { FieldError, Notice, TextField } from './ui';

export function PasswordForm() {
  const [lastResult, action] = useActionState(changePassword, undefined);
  const [form, fields] = useServerForm({
    lastResult,
    defaultValue: { currentPassword: '', newPassword: '', passwordConfirmation: '' },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: passwordChangeSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <TextField label="Mevcut şifre" field={fields.currentPassword} type="password" autoComplete="current-password" />
      <TextField label="Yeni şifre" field={fields.newPassword} type="password" autoComplete="new-password" hint="En az 8 karakter" />
      <TextField label="Yeni şifre (tekrar)" field={fields.passwordConfirmation} type="password" autoComplete="new-password" />
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      {lastResult?.initialValue === null ? <Notice tone="success">Şifreniz değiştirildi.</Notice> : null}
      <SubmitButton>Şifreyi değiştir</SubmitButton>
    </form>
  );
}
