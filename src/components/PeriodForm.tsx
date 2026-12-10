'use client';

import { useActionState } from 'react';
import { donemGuncelle } from '@/lib/eylemler/donem';
import { SubmitButton } from './SubmitButton';
import { Notice, TextField } from './ui';

/** Edits the active period's name and dates. */
export function PeriodForm({ period }: { period: { ad: string; baslangic: string; bitis: string } }) {
  const [d, action] = useActionState(donemGuncelle, {});
  const h = d.hatalar ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <TextField label="Dönem adı" name="ad" defaultValue={d.degerler?.ad ?? period.ad} error={h.ad} placeholder="2026-2027" maxLength={60} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Başlangıç" name="baslangic" type="date" defaultValue={d.degerler?.baslangic ?? period.baslangic} error={h.baslangic} />
        <TextField label="Bitiş" name="bitis" type="date" defaultValue={d.degerler?.bitis ?? period.bitis} error={h.bitis} />
      </div>
      {d.tamam ? <Notice tone="success">{d.mesaj}</Notice> : null}
      <SubmitButton>Kaydet</SubmitButton>
    </form>
  );
}
