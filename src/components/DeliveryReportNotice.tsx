import Link from 'next/link';
import type { DeliveryReport } from '@/lib/actions/notification';
import { Notice } from './ui';

/** WhatsApp gönderim sonucu: gönderilen sayısı, tek tek hatalar ve gönderim durdurulduysa nedeni. */
export function DeliveryReportNotice({ report, isAdmin }: { report: DeliveryReport; isAdmin: boolean }) {
  if (report.message) return <Notice tone="danger">{report.message}</Notice>;
  if (report.sentCount === undefined) return null;
  const failures = report.failures ?? [];
  const tone = report.stopped ? 'danger' : failures.length ? 'warning' : 'success';
  return (
    <Notice tone={tone}>
      <p className="font-medium">{report.sentCount} veliye WhatsApp mesajı gönderildi.</p>
      {failures.length ? (
        <>
          <p className="mt-1">{failures.length} veliye gönderilemedi:</p>
          <ul className="mt-1 list-disc pl-5">
            {failures.map((h, i) => (
              <li key={i}>
                {h.firstName}: {h.error}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {report.stopped ? (
        <p className="mt-2">
          Gönderim durduruldu: {report.stopped.error}
          {report.stopped.remainingCount ? ` Kalan ${report.stopped.remainingCount} veliye gönderilmedi.` : ''}{' '}
          {isAdmin ? (
            <Link href="/admin/whatsapp" className="font-medium underline">
              WhatsApp ayarlarını açın.
            </Link>
          ) : (
            'Kurum yöneticisine haber verin.'
          )}
        </p>
      ) : null}
    </Notice>
  );
}
