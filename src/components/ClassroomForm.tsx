'use client';

import { useActionState } from 'react';
import { sinifKaydet } from '@/lib/actions/institution';
import { SubmitButton } from './SubmitButton';
import { ChipGroup, TextField } from './ui';

export function ClassroomForm({ classroom, teachers }: { classroom?: { id: number; ad: string; sinif_ogretmeni_id: number | null }; teachers: { id: number; ad: string }[] }) {
  const [d, eylem] = useActionState(sinifKaydet.bind(null, classroom?.id ?? null), {});
  return (
    <form action={eylem} className="space-y-4" noValidate>
      <TextField label="Sınıf adı" name="ad" defaultValue={d.degerler?.ad ?? classroom?.ad} error={d.hatalar?.ad} placeholder="7-A" maxLength={20} className="max-w-60" />
      {teachers.length ? (
        <ChipGroup
          label="Sınıf öğretmeni"
          name="ogretmen"
          options={[{ label: 'Yok', value: '' }, ...teachers.map((o) => ({ label: o.ad, value: o.id }))]}
          selected={d.degerler?.ogretmen ?? classroom?.sinif_ogretmeni_id ?? ''}
        />
      ) : (
        <p className="text-sm text-muted">Sınıf öğretmeni atamak için önce Öğretmenler sayfasından hesap açın.</p>
      )}
      <SubmitButton>{classroom ? 'Güncelle' : 'Sınıf ekle'}</SubmitButton>
    </form>
  );
}
