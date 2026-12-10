'use client';

import { useActionState, useRef } from 'react';
import { sifreDegistir } from '@/lib/actions/session';
import { SubmitButton } from './SubmitButton';
import { Notice, TextField } from './ui';

export function PasswordForm() {
  const [d, eylem] = useActionState(sifreDegistir, {});
  const ref = useRef<HTMLFormElement>(null);
  const h = d.hatalar ?? {};
  return (
    <form ref={ref} action={eylem} className="space-y-4" noValidate>
      <TextField label="Mevcut şifre" name="eski" type="password" autoComplete="current-password" error={h.eski} />
      <TextField label="Yeni şifre" name="yeni" type="password" autoComplete="new-password" error={h.yeni} hint="En az 8 karakter" />
      <TextField label="Yeni şifre (tekrar)" name="tekrar" type="password" autoComplete="new-password" error={h.tekrar} />
      {d.tamam ? <Notice tone="success">{d.mesaj}</Notice> : null}
      <SubmitButton>Şifreyi değiştir</SubmitButton>
    </form>
  );
}
