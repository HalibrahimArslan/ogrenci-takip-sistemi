'use client';

import { useActionState, useState } from 'react';
import { SubmitButton } from '@/components/SubmitButton';
import { SmsButton } from '@/components/SmsButton';
import { StickyActionBar, Notice, Card, Badge } from '@/components/ui';
import { sendBulkWhatsApp } from '@/lib/actions/notification';

const BATCH_SIZE = 15;
type Recipient = { guardianId: number; firstName: string; phone: string };

/** WhatsApp ayarlıysa tek tuşla herkese gönderir; değilse 15'lik partiler halinde SMS uygulamasını açar. */
export function BulkNotifier({ source, whatsappEnabled, kind, message, announcementId, recipients }: {
  source: { announcementId?: number; lessonLogId?: number };
  whatsappEnabled: boolean;
  kind: 'announcement' | 'homework';
  message: string;
  announcementId?: number;
  recipients: Recipient[];
}) {
  const [report, action] = useActionState(sendBulkWhatsApp.bind(null, source), {});
  const [openedBatches, setOpenedBatches] = useState<Set<number>>(new Set());
  const batches: Recipient[][] = [];
  for (let i = 0; i < recipients.length; i += BATCH_SIZE) batches.push(recipients.slice(i, i + BATCH_SIZE));

  if (whatsappEnabled) {
    return (
      <form action={action} className="space-y-3">
        <Notice>Mesaj WhatsApp Business üzerinden, onaylı şablonla {recipients.length} veliye otomatik gönderilir.</Notice>
        {report.message ? <Notice tone="danger">{report.message}</Notice> : null}
        {report.sentCount !== undefined ? (
          <Notice tone={report.failures?.length ? 'warning' : 'success'}>
            {report.sentCount} veliye gönderildi.
            {report.failures?.length ? (
              <ul className="mt-1 list-disc pl-5">
                {report.failures.map((h) => (
                  <li key={h.firstName}>
                    {h.firstName}: {h.error}
                  </li>
                ))}
              </ul>
            ) : null}
          </Notice>
        ) : null}
        <StickyActionBar>
          <SubmitButton pendingLabel="Gönderiliyor…">
            WhatsApp ile gönder ({recipients.length} veli)
          </SubmitButton>
        </StickyActionBar>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <Notice tone="warning">
        WhatsApp ayarlı değil. Mesaj uygulaması {BATCH_SIZE} kişilik partiler halinde açılır; her partide Gönder&apos;e siz basarsınız. Bu ekranı telefondan kullanın.
      </Notice>
      {batches.map((p, i) => (
        <Card key={i} className="space-y-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">
              Parti {i + 1}/{batches.length} · {p.length} alıcı
            </span>
            {openedBatches.has(i) ? <Badge tone="success">Açıldı ✓</Badge> : <Badge>Bekliyor</Badge>}
          </div>
          <p className="line-clamp-3 text-[13px] text-muted">{p.map((a) => a.firstName).join(', ')}</p>
          <SmsButton
            recipients={p.map((a) => ({ guardianId: a.guardianId, phone: a.phone }))}
            message={message}
            kind={kind}
            announcementId={announcementId}
            className={openedBatches.has(i) ? 'btn-secondary' : 'btn-primary'}
            onOpened={() => setOpenedBatches((s) => new Set(s).add(i))}
          >
            SMS uygulamasını aç
          </SmsButton>
        </Card>
      ))}
    </div>
  );
}
