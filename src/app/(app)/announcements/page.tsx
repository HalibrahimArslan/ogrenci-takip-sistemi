import Link from 'next/link';
import { EmptyState, Icon, Card, PageHeader, ListRow } from '@/components/ui';
import { hepsi } from '@/lib/db';
import { kullaniciGerekli } from '@/lib/oturum';
import { aktifDonem } from '@/lib/sorgular';
import { tarihSaat } from '@/lib/tarih';

export const metadata = { title: 'Duyurular' };

export default async function AnnouncementsPage() {
  const k = await kullaniciGerekli();
  const yonetici = k.rol === 'yonetici';
  const liste = hepsi<{ id: number; baslik: string; olusturma: string; hedef: string | null; yazar: string; gonderim: number }>(
    `SELECT d.id, d.baslik, d.olusturma, k.ad || ' ' || k.soyad AS yazar,
       CASE WHEN d.tum_kurum = 1 THEN 'Tüm kurum' ELSE
         (SELECT group_concat(s.ad, ', ') FROM duyuru_siniflari ds JOIN siniflar s ON s.id = ds.sinif_id WHERE ds.duyuru_id = d.id) END AS hedef,
       (SELECT COUNT(*) FROM bildirimler b WHERE b.duyuru_id = d.id AND b.sonuc != 'hata') AS gonderim
     FROM duyurular d LEFT JOIN kullanicilar k ON k.id = d.yazar_id
     WHERE d.donem_id = ? ${yonetici ? '' : 'AND d.yazar_id = ?'} ORDER BY d.id DESC`,
    aktifDonem().id,
    ...(yonetici ? [] : [k.id]),
  );
  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Duyurular"
        trailing={
          <Link href="/duyurular/yeni" className="btn-primary">
            <Icon name="plus" /> <span className="hidden sm:inline">Yeni duyuru</span>
          </Link>
        }
      />
      {liste.length === 0 ? (
        <Card>
          <EmptyState message="Henüz duyuru yok." icon="megaphone" action={{ label: 'İlk duyuruyu oluştur', href: '/duyurular/yeni' }} />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {liste.map((d) => (
            <ListRow
              key={d.id}
              href={`/bildirim/toplu?duyuru=${d.id}`}
              title={d.baslik}
              subtitle={[d.hedef ?? '—', tarihSaat(d.olusturma), `${d.gonderim} bildirim`, yonetici ? d.yazar : null].filter(Boolean).join(' · ')}
            />
          ))}
        </Card>
      )}
    </div>
  );
}
