'use client';

import { useActionState, useState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { SubmitButton } from '@/components/SubmitButton';
import { FieldError, TextField, Notice } from '@/components/ui';
import { girisSemasi } from '@/lib/schemas';
import { girisYap } from '@/lib/actions/session';

export function LoginForm() {
  const [lastResult, action] = useActionState(girisYap, undefined);
  const [goster, setGoster] = useState(false);
  const [unuttum, setUnuttum] = useState(false);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: { kadi: '', sifre: '' },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: girisSemasi }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <TextField label="Kullanıcı adı" field={fields.kadi} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" />
      <div>
        <TextField label="Şifre" field={fields.sifre} type={goster ? 'text' : 'password'} autoComplete="current-password" />
        <label className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={goster} onChange={(e) => setGoster(e.target.checked)} className="size-4 accent-primary" />
          Şifreyi göster
        </label>
      </div>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      <SubmitButton className="w-full" pendingLabel="Giriş yapılıyor…">Giriş yap</SubmitButton>
      <button type="button" className="btn-text w-full" onClick={() => setUnuttum(true)}>
        Şifremi unuttum
      </button>
      {unuttum ? <Notice>Şifrenizi kurum yöneticiniz sıfırlayabilir.</Notice> : null}
    </form>
  );
}
