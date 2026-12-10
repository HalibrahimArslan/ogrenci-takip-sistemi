import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LessonForm } from '@/components/LessonForm';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Notice, PageHeader } from '@/components/ui';
import { bir } from '@/lib/db';
import { dersSil } from '@/lib/eylemler/ders';
import { kullaniciGerekli } from '@/lib/oturum';
import { aktifSinifMi, dersler, siniflar } from '@/lib/sorgular';
import { bugun } from '@/lib/tarih';
import type { DersKaydi } from '@/lib/tipler';

export const metadata = { title: 'Ders kaydı' };

export default async function LessonDetailPage({ params }: PageProps<'/dersler/[id]'>) {
  const k = await kullaniciGerekli();
  const kayit = bir<DersKaydi>('SELECT * FROM ders_kayitlari WHERE id = ?', Number((await params).id));
  if (!kayit) notFound();
  const yetkili = aktifSinifMi(kayit.sinif_id) && (k.rol === 'yonetici' || kayit.ogretmen_id === k.id);
  const gecen = bir<{ konu: string }>(
    'SELECT konu FROM ders_kayitlari WHERE sinif_id = ? AND ders_id = ? AND (tarih < ? OR (tarih = ? AND ders_saati < ?)) ORDER BY tarih DESC, ders_saati DESC',
    kayit.sinif_id, kayit.ders_id, kayit.tarih, kayit.tarih, kayit.ders_saati,
  )?.konu;
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Ders kaydı"
        backHref="/dersler"
        trailing={
          kayit.odev && yetkili ? (
            <Link href={`/bildirim/toplu?ders=${kayit.id}`} className="btn-text">
              Ödevi bildir
            </Link>
          ) : undefined
        }
      />
      {!yetkili ? (
        <div className="mb-3">
          <Notice tone="warning">Bu kaydı yalnızca dersi giren öğretmen veya yönetici, aktif dönemde düzenleyebilir.</Notice>
        </div>
      ) : null}
      <LessonForm lesson={kayit} classrooms={siniflar()} subjects={dersler()} today={bugun()} previousTopic={gecen} readOnly={!yetkili} />
      {yetkili ? (
        <div className="mt-6">
          <ConfirmButton action={dersSil.bind(null, kayit.id)} question="Bu ders kaydı silinsin mi?">
            Kaydı sil
          </ConfirmButton>
        </div>
      ) : null}
    </div>
  );
}
