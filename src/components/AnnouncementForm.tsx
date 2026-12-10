'use client';

import { useActionState, useState } from 'react';
import { duyuruKaydet } from '@/lib/eylemler/duyuru';
import { smsOzet, smsUzunluk } from '@/lib/sms';
import { SubmitButton } from './SubmitButton';
import { TextField, StickyActionBar, ChipGroup, Card, TextArea } from './ui';

export function AnnouncementForm({ classrooms, isAdmin, institutionName, whatsappEnabled }: { classrooms: { id: number; ad: string }[]; isAdmin: boolean; institutionName: string; whatsappEnabled: boolean }) {
  const [d, eylem] = useActionState(duyuruKaydet, {});
  const [icerik, setIcerik] = useState(d.degerler?.icerik ?? '');
  const h = d.hatalar ?? {};
  const adet = smsUzunluk(icerik).adet;
  const secenekler = [...(isAdmin ? [{ label: 'Tüm kurum', value: 'tum' }] : []), ...classrooms.map((s) => ({ label: s.ad, value: s.id }))];
  return (
    <form
      action={eylem}
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        if (!window.confirm('Duyuru kaydedilecek ve velilere bildirim ekranı açılacak. Devam edilsin mi?')) e.preventDefault();
      }}
    >
      <Card className="space-y-4 p-4">
        <TextField label="Başlık" name="baslik" defaultValue={d.degerler?.baslik} error={h.baslik} maxLength={80} hint="Uygulamada görünür, mesaja eklenmez." />
        <TextArea
          label="Mesaj"
          name="icerik"
          value={icerik}
          onChange={(e) => setIcerik(e.target.value)}
          error={h.icerik}
          rows={5}
          maxLength={1000}
          placeholder={`Sayın veli, ... ${institutionName}`}
          hint={
            whatsappEnabled
              ? 'WhatsApp mesajı onaylı şablonla gider; kurum adı şablonda yer alır.'
              : icerik
                ? `${smsOzet(icerik)}${adet > 1 ? ` · Mesaj ${adet} SMS olarak gidecek.` : ''}`
                : 'Mesajın sonuna kurum adını yazmayı unutmayın.'
          }
        />
        <ChipGroup label="Kime" name="hedef" multiple options={secenekler} selected={d.degerler?.hedef?.split(',') ?? (classrooms.length === 1 && !isAdmin ? [classrooms[0].id] : [])} error={h.hedef} />
      </Card>
      <StickyActionBar>
        <SubmitButton className="w-full">Kaydet ve velilere bildir</SubmitButton>
      </StickyActionBar>
    </form>
  );
}
