'use client';

import { useActionState } from 'react';
import { ogrenciKaydet } from '@/lib/eylemler/ogrenci';
import { ANNE_BABA_DURUMLARI, type Ogrenci } from '@/lib/tipler';
import { SubmitButton } from './SubmitButton';
import { TextField, StickyActionBar, ChipGroup, Card, TextArea } from './ui';

export function StudentForm({ student, classrooms }: { student?: Ogrenci; classrooms: { id: number; ad: string }[] }) {
  const [d, eylem] = useActionState(ogrenciKaydet.bind(null, student?.id ?? null), {});
  const h = d.hatalar ?? {};
  const g = (ad: keyof Ogrenci) => d.degerler?.[ad] ?? (student ? String(student[ad] ?? '') : undefined);
  return (
    <form action={eylem} className="space-y-4" noValidate>
      <Card className="space-y-4 p-4">
        <TextField label="Öğrenci no" name="okul_no" defaultValue={g('okul_no')} error={h.okul_no} inputMode="numeric" maxLength={6} className="max-w-40" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ad" name="ad" defaultValue={g('ad')} error={h.ad} maxLength={50} />
          <TextField label="Soyad" name="soyad" defaultValue={g('soyad')} error={h.soyad} maxLength={50} />
        </div>
        <TextField label="TC kimlik no" name="tc" defaultValue={g('tc')} error={h.tc} inputMode="numeric" maxLength={11} autoComplete="off" />
        <TextField label="Gittiği okul" name="okul" defaultValue={g('okul')} error={h.okul} placeholder="Atatürk Ortaokulu" maxLength={100} />
      </Card>
      <Card className="space-y-4 p-4">
        <ChipGroup label="Sınıf" name="sinif_id" options={classrooms.map((s) => ({ label: s.ad, value: s.id }))} selected={g('sinif_id') ?? (classrooms.length === 1 ? classrooms[0].id : null)} error={h.sinif_id} />
        <ChipGroup label="Anne-baba durumu" name="anne_baba_durumu" options={ANNE_BABA_DURUMLARI.map((x) => ({ label: x, value: x }))} selected={g('anne_baba_durumu')} error={h.anne_baba_durumu} />
        <TextArea
          label="Adres"
          name="adres"
          defaultValue={g('adres')}
          error={h.adres}
          rows={3}
          maxLength={300}
          hint="Sonuna ilçe / il yazın (örn. Çankaya / Ankara). Listelerde yalnızca bu kısım görünür."
        />
      </Card>
      <StickyActionBar>
        <SubmitButton className="w-full">Kaydet</SubmitButton>
      </StickyActionBar>
    </form>
  );
}
