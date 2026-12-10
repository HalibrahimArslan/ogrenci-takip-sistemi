'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/SubmitButton';
import { TextField, Card } from '@/components/ui';
import { kurulumYap } from '@/lib/actions/session';

export function SetupForm() {
  const [d, eylem] = useActionState(kurulumYap, {});
  const h = d.hatalar ?? {};
  return (
    <form action={eylem} className="space-y-4">
      <Card className="p-4">
        <TextField label="Kurum adı" name="kurum" defaultValue={d.degerler?.kurum} error={h.kurum} placeholder="Başarı Dershanesi" hint="Dershanenizin adı. Veli mesajlarının sonuna eklenir." required />
      </Card>
      <Card className="space-y-4 p-4">
        <h2 className="text-lg font-semibold">Yönetici hesabı</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ad" name="ad" defaultValue={d.degerler?.ad} error={h.ad} autoComplete="given-name" required />
          <TextField label="Soyad" name="soyad" defaultValue={d.degerler?.soyad} error={h.soyad} autoComplete="family-name" required />
        </div>
        <TextField label="Kullanıcı adı" name="kadi" defaultValue={d.degerler?.kadi} error={h.kadi} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" placeholder="ayse.yilmaz" required />
        <TextField label="Şifre" name="sifre" type="password" error={h.sifre} hint="En az 8 karakter" autoComplete="new-password" required />
        <TextField label="Şifre (tekrar)" name="sifre2" type="password" error={h.sifre2} autoComplete="new-password" required />
      </Card>
      <SubmitButton className="w-full">Kurulumu tamamla</SubmitButton>
    </form>
  );
}
