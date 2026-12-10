'use client';

import { useActionState } from 'react';
import { dersKaydet } from '@/lib/eylemler/ders';
import type { DersKaydi } from '@/lib/tipler';
import { SubmitButton } from './SubmitButton';
import { TextField, StickyActionBar, Notice, ChipGroup, Card, TextArea } from './ui';

export function LessonForm({ lesson, classrooms, subjects, today, previousTopic, readOnly }: {
  lesson?: DersKaydi;
  classrooms: { id: number; ad: string }[];
  subjects: { id: number; ad: string }[];
  today: string;
  previousTopic?: string | null;
  readOnly?: boolean;
}) {
  const [d, eylem] = useActionState(dersKaydet.bind(null, lesson?.id ?? null), {});
  const h = d.hatalar ?? {};
  const g = (k: keyof DersKaydi) => d.degerler?.[k] ?? (lesson ? String(lesson[k] ?? '') : undefined);
  return (
    <form action={eylem} className="space-y-4" noValidate>
      <fieldset disabled={readOnly} className="space-y-4">
        <Card className="space-y-4 p-4">
          <TextField label="Tarih" name="tarih" type="date" max={today} defaultValue={g('tarih') ?? today} error={h.tarih} className="max-w-52" />
          <ChipGroup label="Sınıf" name="sinif_id" options={classrooms.map((s) => ({ label: s.ad, value: s.id }))} selected={g('sinif_id')} error={h.sinif_id} />
          <ChipGroup label="Ders" name="ders_id" options={subjects.map((x) => ({ label: x.ad, value: x.id }))} selected={g('ders_id')} error={h.ders_id} />
          <ChipGroup label="Ders saati" name="ders_saati" options={[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ label: `${n}.`, value: n }))} selected={g('ders_saati')} error={h.ders_saati} />
        </Card>
        <Card className="space-y-4 p-4">
          {previousTopic ? <p className="text-sm text-muted">Geçen dersin konusu: {previousTopic}</p> : null}
          <TextField label="İşlenen konu" name="konu" defaultValue={g('konu')} error={h.konu} maxLength={120} />
          <TextArea label="Açıklama (isteğe bağlı)" name="aciklama" defaultValue={g('aciklama')} error={h.aciklama} maxLength={1000} rows={3} />
          <TextArea label="Ödev (isteğe bağlı)" name="odev" defaultValue={g('odev')} error={h.odev} maxLength={500} rows={3} />
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" name="odev_bildir" defaultChecked={d.degerler ? d.degerler.odev_bildir === 'on' : false} className="size-5 accent-primary" />
            Ödev varsa kaydettikten sonra velilere bildir
          </label>
        </Card>
      </fieldset>
      {d.mesaj ? <Notice tone="danger">{d.mesaj}</Notice> : null}
      {!readOnly ? (
        <StickyActionBar>
          <SubmitButton className="w-full">Kaydet</SubmitButton>
        </StickyActionBar>
      ) : null}
    </form>
  );
}
