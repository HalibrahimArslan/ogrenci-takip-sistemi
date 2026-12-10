'use client';

import { useActionState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { dersKaydet } from '@/lib/actions/lesson';
import { dersKaydiSemasi } from '@/lib/schemas';
import type { DersKaydi } from '@/lib/types';
import { DateField } from './DateField';
import { SubmitButton } from './SubmitButton';
import { FieldError, TextField, StickyActionBar, ChipGroup, Card, TextArea } from './ui';

export function LessonForm({ lesson, classrooms, subjects, today, previousTopic, readOnly }: {
  lesson?: DersKaydi;
  classrooms: { id: number; ad: string }[];
  subjects: { id: number; ad: string }[];
  today: string;
  previousTopic?: string | null;
  readOnly?: boolean;
}) {
  const [lastResult, action] = useActionState(dersKaydet.bind(null, lesson?.id ?? null), undefined);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: {
      tarih: lesson?.tarih ?? today,
      sinif_id: lesson ? String(lesson.sinif_id) : '',
      ders_id: lesson ? String(lesson.ders_id) : '',
      ders_saati: lesson ? String(lesson.ders_saati) : '',
      konu: lesson?.konu ?? '',
      aciklama: lesson?.aciklama ?? '',
      odev: lesson?.odev ?? '',
      odev_bildir: false,
    },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: dersKaydiSemasi }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <fieldset disabled={readOnly} className="space-y-4">
        <Card className="space-y-4 p-4">
          <DateField label="Tarih" field={fields.tarih} max={today} className="max-w-52" />
          <ChipGroup label="Sınıf" field={fields.sinif_id} options={classrooms.map((s) => ({ label: s.ad, value: s.id }))} />
          <ChipGroup label="Ders" field={fields.ders_id} options={subjects.map((x) => ({ label: x.ad, value: x.id }))} />
          <ChipGroup label="Ders saati" field={fields.ders_saati} options={[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ label: `${n}.`, value: n }))} />
        </Card>
        <Card className="space-y-4 p-4">
          {previousTopic ? <p className="text-sm text-muted">Geçen dersin konusu: {previousTopic}</p> : null}
          <TextField label="İşlenen konu" field={fields.konu} maxLength={120} />
          <TextArea label="Açıklama (isteğe bağlı)" field={fields.aciklama} maxLength={1000} rows={3} />
          <TextArea label="Ödev (isteğe bağlı)" field={fields.odev} maxLength={500} rows={3} />
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
            <input key={fields.odev_bildir.key} type="checkbox" name={fields.odev_bildir.name} form={fields.odev_bildir.formId} defaultChecked={!!fields.odev_bildir.initialValue} className="size-5 accent-primary" />
            Ödev varsa kaydettikten sonra velilere bildir
          </label>
        </Card>
      </fieldset>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      {!readOnly ? (
        <StickyActionBar>
          <SubmitButton>Kaydet</SubmitButton>
        </StickyActionBar>
      ) : null}
    </form>
  );
}
