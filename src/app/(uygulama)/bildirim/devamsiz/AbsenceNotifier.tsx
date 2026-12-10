'use client';

import { useActionState, useState } from 'react';
import { SubmitButton } from '@/components/SubmitButton';
import { SmsButton } from '@/components/SmsButton';
import { StickyActionBar, Notice, Card, TextArea, Badge } from '@/components/ui';
import { devamsizWhatsapp } from '@/lib/eylemler/bildirim';
import { telefonBicim } from '@/lib/dogrulama';
import { DEVAMSIZLIK_SABLONU, sablonDoldur, smsOzet } from '@/lib/sms';
import { kisaTarih } from '@/lib/tarih';

type Veli = { id: number; ad: string; yakinlik: string; telefon: string; alir: boolean };
type Ogr = { id: number; ad: string; son: string | null; kanal: string | null; veliler: Veli[] };

function statusBadge(son: string | null, kanal: string | null) {
  if (!son) return <Badge>Bildirilmedi</Badge>;
  if (son === 'hata') return <Badge tone="danger">Gönderilemedi</Badge>;
  if (kanal === 'whatsapp') return <Badge tone="success">WhatsApp ✓</Badge>;
  return <Badge tone="success">SMS açıldı ✓</Badge>;
}

export function AbsenceNotifier({ classroomId, date, institutionName, whatsappEnabled, students }: {
  classroomId: number; date: string; institutionName: string; whatsappEnabled: boolean; students: Ogr[];
}) {
  const [rapor, eylem] = useActionState(devamsizWhatsapp.bind(null, classroomId, date), {});
  const [secim, setSecim] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(students.flatMap((o) => o.veliler.map((v) => [`${o.id}-${v.id}`, v.alir]))),
  );
  const [sablon, setSablon] = useState(DEVAMSIZLIK_SABLONU.replace('okula', 'kurumumuza'));
  const metin = (o: Ogr) => sablonDoldur(sablon, { ad_soyad: o.ad, tarih: kisaTarih(date), kurum_adi: institutionName, okul_adi: institutionName });
  const secilen = (o: Ogr) => o.veliler.filter((v) => secim[`${o.id}-${v.id}`]);
  const toplam = students.reduce((t, o) => t + secilen(o).length, 0);

  return (
    <form action={eylem} className="space-y-3">
      {whatsappEnabled ? (
        <Notice>Mesajlar WhatsApp Business üzerinden, onaylı şablonla otomatik gönderilir.</Notice>
      ) : (
        <>
          <Notice tone="warning">
            WhatsApp ayarlı değil. Her öğrenci için telefonun mesaj uygulaması hazır metinle açılır; Gönder&apos;e siz basarsınız. Bu ekranı telefondan kullanın.
          </Notice>
          <TextArea
            label="Mesaj"
            name="sablon"
            value={sablon}
            onChange={(e) => setSablon(e.target.value)}
            rows={3}
            hint={`Öğrenci adı her mesajda otomatik yazılır · ${smsOzet(metin(students[0]))}`}
          />
          <Card className="bg-primary-soft p-3 text-sm text-blue-900 shadow-none">
            <div className="text-xs font-semibold">Örnek mesaj</div>
            {metin(students[0])}
          </Card>
        </>
      )}

      {rapor.mesaj ? <Notice tone="danger">{rapor.mesaj}</Notice> : null}
      {rapor.gonderilen !== undefined ? (
        <Notice tone={rapor.hatali?.length ? 'warning' : 'success'}>
          {rapor.gonderilen} veliye WhatsApp mesajı gönderildi.
          {rapor.hatali?.length ? (
            <ul className="mt-1 list-disc pl-5">
              {rapor.hatali.map((h) => (
                <li key={h.ad}>
                  {h.ad}: {h.hata}
                </li>
              ))}
            </ul>
          ) : null}
        </Notice>
      ) : null}

      <h2 className="pt-2 text-lg font-semibold">Alıcılar</h2>
      {students.map((o) => (
        <Card key={o.id} className="space-y-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">{o.ad}</span>
            {statusBadge(o.son, o.kanal)}
          </div>
          {o.veliler.length === 0 ? (
            <p className="text-sm text-absent">Kayıtlı veli telefonu yok, bu öğrenci atlanır.</p>
          ) : (
            o.veliler.map((v) => {
              const a = `${o.id}-${v.id}`;
              return (
                <label key={v.id} className={`flex min-h-11 cursor-pointer items-center gap-3 text-sm ${v.alir ? '' : 'opacity-60'}`}>
                  <input
                    type="checkbox"
                    name="veli"
                    value={a}
                    checked={!!secim[a]}
                    onChange={(e) => setSecim((s) => ({ ...s, [a]: e.target.checked }))}
                    className="size-5 accent-primary"
                  />
                  <span>
                    {v.ad} · {v.yakinlik} · {telefonBicim(v.telefon)}
                    {v.alir ? '' : ' (bildirim istemiyor)'}
                  </span>
                </label>
              );
            })
          )}
          {!whatsappEnabled && secilen(o).length ? (
            <SmsButton
              recipients={secilen(o).map((v) => ({ guardianId: v.id, phone: v.telefon }))}
              message={metin(o)}
              kind="devamsizlik"
              studentId={o.id}
              relatedDate={date}
              opened={!!o.son && o.son !== 'hata'}
            >
              SMS uygulamasını aç ({secilen(o).length} veli)
            </SmsButton>
          ) : null}
        </Card>
      ))}

      {whatsappEnabled ? (
        <StickyActionBar>
          <SubmitButton className="w-full" pendingLabel="Gönderiliyor…">
            WhatsApp ile gönder ({toplam} veli)
          </SubmitButton>
        </StickyActionBar>
      ) : null}
    </form>
  );
}
