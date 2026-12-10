'use client';

import { useActionState, useState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { duyuruKaydet } from '@/lib/actions/announcement';
import { duyuruSemasi } from '@/lib/schemas';
import { smsOzet, smsUzunluk } from '@/lib/sms';
import { SubmitButton } from './SubmitButton';
import { FieldError, TextField, StickyActionBar, ChipGroup, Card, TextArea } from './ui';

export function AnnouncementForm({ classrooms, isAdmin, institutionName, whatsappEnabled }: { classrooms: { id: number; ad: string }[]; isAdmin: boolean; institutionName: string; whatsappEnabled: boolean }) {
  const [lastResult, action] = useActionState(duyuruKaydet, undefined);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: { baslik: '', icerik: '', hedef: classrooms.length === 1 && !isAdmin ? [String(classrooms[0].id)] : [] },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: duyuruSemasi }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  const [icerik, setIcerik] = useState(String(fields.icerik.initialValue ?? ''));
  const adet = smsUzunluk(icerik).adet;
  const secenekler = [...(isAdmin ? [{ label: 'Tüm kurum', value: 'tum' }] : []), ...classrooms.map((s) => ({ label: s.ad, value: s.id }))];
  return (
    <form
      id={form.id}
      action={action}
      onSubmit={(e) => {
        if (!window.confirm('Duyuru kaydedilecek ve velilere bildirim ekranı açılacak. Devam edilsin mi?')) {
          e.preventDefault();
          return;
        }
        form.onSubmit(e);
      }}
      className="space-y-4"
      noValidate
    >
      <Card className="space-y-4 p-4">
        <TextField label="Başlık" field={fields.baslik} maxLength={80} hint="Uygulamada görünür, mesaja eklenmez." />
        <TextArea
          label="Mesaj"
          field={fields.icerik}
          onChange={(e) => setIcerik(e.target.value)}
          rows={5}
          maxLength={1000}
          placeholder={`örn. Sayın veli, ... ${institutionName}`}
          hint={
            whatsappEnabled
              ? 'WhatsApp mesajı onaylı şablonla gider; kurum adı şablonda yer alır.'
              : icerik
                ? `${smsOzet(icerik)}${adet > 1 ? ` · Mesaj ${adet} SMS olarak gidecek.` : ''}`
                : 'Mesajın sonuna kurum adını yazmayı unutmayın.'
          }
        />
        <ChipGroup label="Kime" field={fields.hedef} multiple options={secenekler} />
      </Card>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      <StickyActionBar>
        <SubmitButton>Kaydet ve velilere bildir</SubmitButton>
      </StickyActionBar>
    </form>
  );
}
