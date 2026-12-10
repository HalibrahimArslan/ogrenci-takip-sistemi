'use client';

import { useActionState, useState } from 'react';
import { SubmitButton } from '@/components/SubmitButton';
import { TextField, Notice } from '@/components/ui';
import { girisYap } from '@/lib/eylemler/oturum';

export function LoginForm() {
  const [d, eylem] = useActionState(girisYap, {});
  const [goster, setGoster] = useState(false);
  const [unuttum, setUnuttum] = useState(false);
  return (
    <form action={eylem} className="space-y-4">
      <TextField label="Kullanıcı adı" name="kadi" defaultValue={d.degerler?.kadi} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" required />
      <div>
        <TextField label="Şifre" name="sifre" type={goster ? 'text' : 'password'} autoComplete="current-password" required />
        <label className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={goster} onChange={(e) => setGoster(e.target.checked)} className="size-4 accent-primary" />
          Şifreyi göster
        </label>
      </div>
      {d.mesaj ? <Notice tone="danger">{d.mesaj}</Notice> : null}
      <SubmitButton className="w-full" pendingLabel="Giriş yapılıyor…">Giriş yap</SubmitButton>
      <button type="button" className="btn-text w-full" onClick={() => setUnuttum(true)}>
        Şifremi unuttum
      </button>
      {unuttum ? <Notice>Şifrenizi kurum yöneticiniz sıfırlayabilir.</Notice> : null}
    </form>
  );
}
