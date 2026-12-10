import { Notice, EmptyState, Card, PageHeader } from '@/components/ui';
import { topluKaynak } from '@/lib/notificationData';
import { kullaniciGerekli } from '@/lib/session';
import { smsOzet } from '@/lib/sms';
import { whatsappAcik } from '@/lib/whatsapp';
import { BulkNotifier } from './BulkNotifier';

export const metadata = { title: 'Toplu bildirim' };

export default async function BulkNotificationPage({ searchParams }: PageProps<'/notify/bulk'>) {
  const k = await kullaniciGerekli();
  const sp = await searchParams;
  const kaynak = { duyuruId: Number(sp.duyuru) || undefined, dersKaydiId: Number(sp.ders) || undefined };
  const v = topluKaynak(kaynak, k);
  const geri = kaynak.duyuruId ? '/announcements' : '/lessons';
  if (!v) {
    return (
      <>
        <PageHeader title="Toplu bildirim" backHref={geri} />
        <Notice tone="warning">Kayıt bulunamadı veya yetkiniz yok.</Notice>
      </>
    );
  }
  return (
    <div className="max-w-3xl">
      <PageHeader title={v.baslik} subtitle={`${v.alicilar.length} veli`} backHref={geri} />
      <Card className="mb-3 space-y-1 p-4">
        <div className="text-sm font-medium text-muted">Mesaj</div>
        <p className="whitespace-pre-line">{v.metin}</p>
        {!whatsappAcik() ? <p className="text-xs text-muted">{smsOzet(v.metin)}</p> : null}
      </Card>
      {v.alicilar.length === 0 ? (
        <EmptyState message="Bildirim alacak kayıtlı veli bulunamadı." icon="users" />
      ) : (
        <BulkNotifier
          source={kaynak}
          whatsappEnabled={whatsappAcik()}
          kind={v.tur}
          message={v.metin}
          announcementId={v.duyuruId ?? undefined}
          recipients={v.alicilar.map((a) => ({ veliId: a.veli_id, ad: a.ad, telefon: a.telefon }))}
        />
      )}
    </div>
  );
}
