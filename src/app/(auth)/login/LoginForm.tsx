'use client';

import { useActionState, useState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { SubmitButton } from '@/components/SubmitButton';
import { FieldError, TextField, Notice } from '@/components/ui';
import { loginSchema } from '@/lib/schemas';
import { logIn } from '@/lib/actions/session';

export function LoginForm() {
  const [lastResult, action] = useActionState(logIn, undefined);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [form, fields] = useServerForm({
    lastResult,
    defaultValue: { username: '', password: '' },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: loginSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <TextField label="Kullanıcı adı" field={fields.username} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" />
      <div>
        <TextField label="Şifre" field={fields.password} type={showPassword ? 'text' : 'password'} autoComplete="current-password" />
        <label className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} className="size-4 accent-primary" />
          Şifreyi göster
        </label>
      </div>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      <SubmitButton className="w-full" pendingLabel="Giriş yapılıyor…">Giriş yap</SubmitButton>
      <button type="button" className="btn-text w-full" onClick={() => setShowForgotHelp(true)}>
        Şifremi unuttum
      </button>
      {showForgotHelp ? <Notice>Şifrenizi kurum yöneticiniz sıfırlayabilir.</Notice> : null}
    </form>
  );
}
