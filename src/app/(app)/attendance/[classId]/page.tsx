import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Notice, EmptyState, Icon, PageHeader } from '@/components/ui';
import { bir } from '@/lib/db';
import { kullaniciGerekli } from '@/lib/session';
import { aktifSinifMi, sinifaYetkili, sinifOgrencileri, yoklama } from '@/lib/queries';
import { bugun, gecerliTarih, gunEkle, tarihSaat, uzunTarih } from '@/lib/date';
import { AttendanceForm } from './AttendanceForm';

export const metadata = { title: 'Yoklama' };

export default async function AttendancePage({ params, searchParams }: PageProps<'/attendance/[classId]'>) {
  const k = await kullaniciGerekli();
  const sinifId = Number((await params).classId);
  const sinif = bir<{ ad: string }>('SELECT ad FROM siniflar WHERE id = ?', sinifId);
  if (!sinif) notFound();

  const yonetici = k.rol === 'yonetici';
  const sp = await searchParams;
  const istenen = typeof sp.tarih === 'string' && gecerliTarih(sp.tarih) ? sp.tarih : bugun();
  const enEski = yonetici ? gunEkle(bugun(), -30) : bugun();
  const tarih = istenen > bugun() || istenen < enEski ? bugun() : istenen;

  const ogrenciler = sinifOgrencileri(sinifId);
  const kayitlar = yoklama(sinifId, tarih);
  const kayitli = Object.fromEntries(kayitlar.map((r) => [r.ogrenci_id, r.durum]));
  const son = kayitlar.map((r) => r.kayit_zamani).sort().pop();
  const yetkili = sinifaYetkili(k, sinifId);

  return (
    <div className="max-w-3xl">
      <PageHeader title={`${sinif.ad} · Yoklama`} backHref="/" />
      <div className="mb-3 flex items-center justify-between rounded-card bg-white px-1 py-1 shadow-[0_1px_3px_rgba(17,24,39,0.08)]">
        {yonetici && tarih > enEski ? (
          <Link href={`?tarih=${gunEkle(tarih, -1)}`} aria-label="Önceki gün" className="inline-flex size-11 items-center justify-center rounded-full hover:bg-divider">
            <Icon name="chevronLeft" />
          </Link>
        ) : (
          <span className="size-11" />
        )}
        <span className="font-semibold">{uzunTarih(tarih)}</span>
        {yonetici && tarih < bugun() ? (
          <Link href={`?tarih=${gunEkle(tarih, 1)}`} aria-label="Sonraki gün" className="inline-flex size-11 items-center justify-center rounded-full hover:bg-divider">
            <Icon name="chevronRight" />
          </Link>
        ) : (
          <span className="size-11" />
        )}
      </div>
      {!aktifSinifMi(sinifId) ? (
        <Notice tone="warning">Bu sınıf arşivlenmiş bir döneme ait; yoklaması değiştirilemez.</Notice>
      ) : !yetkili ? (
        <Notice tone="warning">Bu sınıfın yoklamasını yalnızca sınıf öğretmeni veya yönetici alabilir.</Notice>
      ) : ogrenciler.length === 0 ? (
        <EmptyState message="Bu sınıfta kayıtlı öğrenci yok." icon="users" />
      ) : (
        <>
          {son ? (
            <div className="mb-3">
              <Notice>Bu yoklama {tarihSaat(son).split(' ')[1]}&apos;de kaydedildi. Değişiklikler güncellenir.</Notice>
            </div>
          ) : null}
          <AttendanceForm
            key={tarih}
            classroomId={sinifId}
            date={tarih}
            students={ogrenciler.map((o) => ({ id: o.id, no: o.okul_no, ad: `${o.ad} ${o.soyad}`, durum: kayitli[o.id] ?? 'G' }))}
            isUpdate={kayitlar.length > 0}
          />
        </>
      )}
    </div>
  );
}
