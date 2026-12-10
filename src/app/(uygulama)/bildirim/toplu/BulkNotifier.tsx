'use client';

import { useActionState, useState } from 'react';
import { SubmitButton } from '@/components/SubmitButton';
import { SmsButton } from '@/components/SmsButton';
import { StickyActionBar, Notice, Card, Badge } from '@/components/ui';
import { topluWhatsapp } from '@/lib/eylemler/bildirim';

const PARTI = 15;
type Alici = { veliId: number; ad: string; telefon: string };

/** WhatsApp ayarlıysa tek tuşla herkese gönderir; değilse 15'lik partiler halinde SMS uygulamasını açar. */
export function BulkNotifier({ source, whatsappEnabled, kind, message, announcementId, recipients }: {
  source: { announcementId?: number; dersKaydiId?: number };
  whatsappEnabled: boolean;
  kind: 'duyuru' | 'odev';
  message: string;
  announcementId?: number;
  recipients: Alici[];
}) {
  const [rapor, eylem] = useActionState(topluWhatsapp.bind(null, source), {});
  const [acilan, setAcilan] = useState<Set<number>>(new Set());
  const partiler: Alici[][] = [];
  for (let i = 0; i < recipients.length; i += PARTI) partiler.push(recipients.slice(i, i + PARTI));

  if (whatsappEnabled) {
    return (
      <form action={eylem} className="space-y-3">
        <Notice>Mesaj WhatsApp Business üzerinden, onaylı şablonla {recipients.length} veliye otomatik gönderilir.</Notice>
        {rapor.mesaj ? <Notice tone="danger">{rapor.mesaj}</Notice> : null}
        {rapor.gonderilen !== undefined ? (
          <Notice tone={rapor.hatali?.length ? 'warning' : 'success'}>
            {rapor.gonderilen} veliye gönderildi.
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
        <StickyActionBar>
          <SubmitButton className="w-full" pendingLabel="Gönderiliyor…">
            WhatsApp ile gönder ({recipients.length} veli)
          </SubmitButton>
        </StickyActionBar>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <Notice tone="warning">
        WhatsApp ayarlı değil. Mesaj uygulaması {PARTI} kişilik partiler halinde açılır; her partide Gönder&apos;e siz basarsınız. Bu ekranı telefondan kullanın.
      </Notice>
      {partiler.map((p, i) => (
        <Card key={i} className="space-y-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">
              Parti {i + 1}/{partiler.length} · {p.length} alıcı
            </span>
            {acilan.has(i) ? <Badge tone="success">Açıldı ✓</Badge> : <Badge>Bekliyor</Badge>}
          </div>
          <p className="line-clamp-3 text-[13px] text-muted">{p.map((a) => a.ad).join(', ')}</p>
          <SmsButton
            recipients={p.map((a) => ({ guardianId: a.veliId, phone: a.telefon }))}
            message={message}
            kind={kind}
            announcementId={announcementId}
            className={acilan.has(i) ? 'btn-secondary' : 'btn-primary'}
            onOpened={() => setAcilan((s) => new Set(s).add(i))}
          >
            SMS uygulamasını aç
          </SmsButton>
        </Card>
      ))}
    </div>
  );
}
