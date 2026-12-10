'use client';

import { useActionState } from 'react';
import { telefonBicim } from '@/lib/dogrulama';
import { kullaniciKaydet } from '@/lib/eylemler/kurum';
import type { Kullanici } from '@/lib/tipler';
import { SubmitButton } from './SubmitButton';
import { ChipGroup, Card, StickyActionBar, TextField } from './ui';

export function UserForm({ user, isSelf }: { user?: Kullanici; isSelf: boolean }) {
  const [d, eylem] = useActionState(kullaniciKaydet.bind(null, user?.id ?? null), {});
  const h = d.hatalar ?? {};
  const g = (k: 'ad' | 'soyad' | 'kadi' | 'telefon') =>
    d.degerler?.[k] ?? (k === 'kadi' ? user?.kullanici_adi : k === 'telefon' ? (user?.telefon ? telefonBicim(user.telefon) : undefined) : user?.[k]);
  return (
    <form action={eylem} className="space-y-4" noValidate>
      <Card className="space-y-4 p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ad" name="ad" defaultValue={g('ad')} error={h.ad} />
          <TextField label="Soyad" name="soyad" defaultValue={g('soyad')} error={h.soyad} />
        </div>
        <TextField label="Kullanıcı adı" name="kadi" defaultValue={g('kadi')} error={h.kadi} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" />
        <TextField label="Cep telefonu (isteğe bağlı)" name="telefon" type="tel" defaultValue={g('telefon')} error={h.telefon} placeholder="05XX XXX XX XX" />
        <TextField
          label={user ? 'Yeni şifre' : 'Şifre'}
          name="sifre"
          type="text"
          autoComplete="new-password"
          error={h.sifre}
          hint={user ? 'Boş bırakırsanız şifre değişmez.' : 'En az 8 karakter. Öğretmene iletin; Profil sayfasından değiştirebilir.'}
        />
        {!isSelf ? (
          <>
            <ChipGroup
              label="Rol"
              name="rol"
              options={[
                { label: 'Öğretmen', value: 'ogretmen' },
                { label: 'Yönetici', value: 'yonetici' },
              ]}
              selected={d.degerler?.rol ?? user?.rol ?? 'ogretmen'}
              error={h.rol}
            />
            <label className="flex min-h-12 cursor-pointer items-center justify-between">
              <span>Hesap aktif</span>
              <input type="checkbox" name="aktif" defaultChecked={d.degerler ? d.degerler.aktif === 'on' : user ? !!user.aktif : true} className="size-6 accent-primary" />
            </label>
          </>
        ) : null}
      </Card>
      <StickyActionBar>
        <SubmitButton className="w-full">Kaydet</SubmitButton>
      </StickyActionBar>
    </form>
  );
}
