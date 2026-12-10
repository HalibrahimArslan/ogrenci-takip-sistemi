import { notFound } from 'next/navigation';
import { Notice, EmptyState, PageHeader } from '@/components/ui';
import { bir, hepsi } from '@/lib/db';
import { kullaniciGerekli, kurumAdi } from '@/lib/oturum';
import { ogrenciVelileri, sinifaYetkili } from '@/lib/sorgular';
import { bugun, gecerliTarih, kisaTarih } from '@/lib/tarih';
import { whatsappAcik } from '@/lib/whatsapp';
import { AbsenceNotifier } from './AbsenceNotifier';

export const metadata = { title: 'Velilere bildirim' };

export default async function AbsenceNotificationPage({ searchParams }: PageProps<'/bildirim/devamsiz'>) {
  const k = await kullaniciGerekli();
  const sp = await searchParams;
  const sinifId = Number(sp.sinif);
  const tarih = typeof sp.tarih === 'string' && gecerliTarih(sp.tarih) ? sp.tarih : bugun();
  const sinif = bir<{ ad: string }>('SELECT ad FROM siniflar WHERE id = ?', sinifId);
  if (!sinif) notFound();
  if (!sinifaYetkili(k, sinifId)) return <Notice tone="warning">Bu sınıf için yetkiniz yok.</Notice>;

  const ogrenciler = hepsi<{ id: number; ad: string; soyad: string; son: string | null; kanal: string | null }>(
    `SELECT o.id, o.ad, o.soyad,
       (SELECT sonuc FROM bildirimler b WHERE b.ogrenci_id = o.id AND b.tur = 'devamsizlik' AND b.ilgili_tarih = y.tarih ORDER BY (b.sonuc != 'hata') DESC, b.id DESC LIMIT 1) AS son,
       (SELECT kanal FROM bildirimler b WHERE b.ogrenci_id = o.id AND b.tur = 'devamsizlik' AND b.ilgili_tarih = y.tarih ORDER BY (b.sonuc != 'hata') DESC, b.id DESC LIMIT 1) AS kanal
     FROM yoklamalar y JOIN ogrenciler o ON o.id = y.ogrenci_id
     WHERE o.sinif_id = ? AND y.tarih = ? AND y.durum = 'Y'
     ORDER BY CAST(o.okul_no AS INTEGER), o.ad`,
    sinifId, tarih,
  );

  return (
    <div className="max-w-3xl">
      <PageHeader title="Velilere bildirim" subtitle={`${sinif.ad} · ${kisaTarih(tarih)} · ${ogrenciler.length} öğrenci gelmedi`} backHref="/" />
      {sp.yeni ? (
        <div className="mb-3">
          <Notice tone="success">Yoklama kaydedildi.</Notice>
        </div>
      ) : null}
      {ogrenciler.length === 0 ? (
        <EmptyState message="Bu tarihte gelmeyen öğrenci yok." />
      ) : (
        <AbsenceNotifier
          classroomId={sinifId}
          date={tarih}
          institutionName={kurumAdi() ?? ''}
          whatsappEnabled={whatsappAcik()}
          students={ogrenciler.map((o) => ({
            id: o.id,
            ad: `${o.ad} ${o.soyad}`,
            son: o.son,
            kanal: o.kanal,
            veliler: ogrenciVelileri(o.id).map((v) => ({ id: v.id, ad: `${v.ad} ${v.soyad}`, yakinlik: v.yakinlik ?? '', telefon: v.telefon, alir: !!v.sms_alsin })),
          }))}
        />
      )}
    </div>
  );
}
