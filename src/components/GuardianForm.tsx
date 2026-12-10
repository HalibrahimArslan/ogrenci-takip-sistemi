'use client';

import { useActionState, useState } from 'react';
import { telefonBicim } from '@/lib/dogrulama';
import { veliKaydet } from '@/lib/eylemler/ogrenci';
import { YAKINLIKLAR, type Veli } from '@/lib/tipler';
import { SubmitButton } from './SubmitButton';
import { TextField, StickyActionBar, Notice, ChipGroup, Card } from './ui';

export function GuardianForm({ studentId, guardian }: { studentId: number; guardian?: Veli }) {
  const [d, eylem] = useActionState(veliKaydet.bind(null, studentId, guardian?.id ?? null), {});
  const [tel, setTel] = useState(guardian ? telefonBicim(guardian.telefon) : '');
  const h = d.hatalar ?? {};
  return (
    <form action={eylem} className="space-y-4" noValidate>
      <Card className="space-y-4 p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ad" name="ad" defaultValue={d.degerler?.ad ?? guardian?.ad} error={h.ad} maxLength={50} />
          <TextField label="Soyad" name="soyad" defaultValue={d.degerler?.soyad ?? guardian?.soyad} error={h.soyad} maxLength={50} />
        </div>
        <TextField
          label="Cep telefonu"
          name="telefon"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="05XX XXX XX XX"
          value={tel}
          onChange={(e) => setTel(telefonBicim(e.target.value))}
          error={h.telefon}
        />
        <ChipGroup label="Yakınlık" name="yakinlik" options={YAKINLIKLAR.map((y) => ({ label: y, value: y }))} selected={d.degerler?.yakinlik ?? guardian?.yakinlik ?? 'Anne'} error={h.yakinlik} />
        <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block">Bildirim alsın</span>
            <span className="block text-xs text-muted">Devamsızlık, duyuru ve ödev mesajları bu numaraya gider.</span>
          </span>
          <input type="checkbox" name="sms" defaultChecked={d.degerler ? d.degerler.sms === 'on' : guardian ? !!guardian.sms_alsin : true} className="size-6 accent-primary" />
        </label>
      </Card>
      {d.bagla ? (
        <>
          <input type="hidden" name="bagla" value="1" />
          <Notice tone="warning">{d.bagla}</Notice>
        </>
      ) : null}
      <StickyActionBar>
        <SubmitButton className="w-full">{d.bagla ? 'Veliyi bağla' : 'Kaydet'}</SubmitButton>
      </StickyActionBar>
    </form>
  );
}
