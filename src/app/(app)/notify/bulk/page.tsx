import { Notice, EmptyState, Card, PageHeader } from '@/components/ui';
import { getBulkNotificationSource } from '@/lib/notificationData';
import { requireUser } from '@/lib/session';
import { summarizeSms } from '@/lib/sms';
import { isWhatsAppEnabled } from '@/lib/whatsapp';
import { BulkNotifier } from './BulkNotifier';

export const metadata = { title: 'Toplu bildirim' };

export default async function BulkNotificationPage({ searchParams }: PageProps<'/notify/bulk'>) {
  const k = await requireUser();
  const sp = await searchParams;
  const source = { announcementId: Number(sp.announcement) || undefined, lessonLogId: Number(sp.lesson) || undefined };
  const v = getBulkNotificationSource(source, k);
  const whatsappEnabled = isWhatsAppEnabled();
  const backHref = source.announcementId ? '/announcements' : '/lessons';
  if (!v) {
    return (
      <>
        <PageHeader title="Toplu bildirim" backHref={backHref} />
        <Notice tone="warning">Kayıt bulunamadı veya yetkiniz yok.</Notice>
      </>
    );
  }
  return (
    <div>
      <PageHeader title={v.title} subtitle={`${v.recipients.length} veli`} backHref={backHref} />
      <Card className="mb-3 space-y-1 p-4">
        <div className="text-sm font-medium text-muted">Mesaj</div>
        <p className="whitespace-pre-line">{v.message}</p>
        {!whatsappEnabled ? <p className="text-xs text-muted">{summarizeSms(v.message)}</p> : null}
      </Card>
      {v.recipients.length === 0 ? (
        <EmptyState message="Bildirim alacak kayıtlı veli bulunamadı." icon="users" />
      ) : (
        <BulkNotifier
          source={source}
          whatsappEnabled={whatsappEnabled}
          isAdmin={k.role === 'admin'}
          kind={v.type}
          message={v.message}
          announcementId={v.announcementId ?? undefined}
          recipients={v.recipients.map((a) => ({ guardianId: a.guardianId, firstName: a.name, phone: a.phone }))}
        />
      )}
    </div>
  );
}
