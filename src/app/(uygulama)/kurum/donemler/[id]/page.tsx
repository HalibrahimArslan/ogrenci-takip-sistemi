import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, Card, EmptyState, Notice, PageHeader, Section } from '@/components/ui';
import { bir, hepsi } from '@/lib/db';
import { yoneticiGerekli } from '@/lib/oturum';
import type { Donem } from '@/lib/sorgular';
import { kisaTarih } from '@/lib/tarih';

export const metadata = { title: 'Dönem' };

/** Read-only summary of a period: classes, enrolled students, attendance rate and lesson count. */
export default async function PeriodDetailPage({ params }: PageProps<'/kurum/donemler/[id]'>) {
  await yoneticiGerekli();
  const donem = bir<Donem>('SELECT id, ad, baslangic, bitis, durum FROM donemler WHERE id = ?', Number((await params).id));
  if (!donem) notFound();
  const siniflar = hepsi<{ id: number; ad: string; ogretmen: string | null; ogrenci: number; ayrilan: number; geldi: number; toplam: number; ders: number }>(
    `SELECT s.id, s.ad, k.ad || ' ' || k.soyad AS ogretmen,
       (SELECT COUNT(*) FROM sinif_kayitlari sk WHERE sk.sinif_id = s.id) AS ogrenci,
       (SELECT COUNT(*) FROM sinif_kayitlari sk WHERE sk.sinif_id = s.id AND sk.ayrilma_nedeni = 'ayrildi') AS ayrilan,
       (SELECT COUNT(*) FROM yoklamalar y JOIN sinif_kayitlari sk ON sk.ogrenci_id = y.ogrenci_id AND sk.sinif_id = s.id
          WHERE y.tarih BETWEEN ? AND ? AND y.durum IN ('G','GK')) AS geldi,
       (SELECT COUNT(*) FROM yoklamalar y JOIN sinif_kayitlari sk ON sk.ogrenci_id = y.ogrenci_id AND sk.sinif_id = s.id
          WHERE y.tarih BETWEEN ? AND ?) AS toplam,
       (SELECT COUNT(*) FROM ders_kayitlari dk WHERE dk.sinif_id = s.id) AS ders
     FROM siniflar s LEFT JOIN kullanicilar k ON k.id = s.sinif_ogretmeni_id
     WHERE s.donem_id = ? ORDER BY s.ad`,
    donem.baslangic, donem.bitis, donem.baslangic, donem.bitis, donem.id,
  );
  return (
    <div className="max-w-4xl">
      <PageHeader
        title={donem.ad}
        subtitle={
          <span className="flex items-center gap-2">
            {kisaTarih(donem.baslangic)} – {kisaTarih(donem.bitis)}
            {donem.durum === 'aktif' ? <Badge tone="success">Aktif</Badge> : <Badge>Arşiv</Badge>}
          </span>
        }
        backHref="/kurum/donemler"
        trailing={
          <Link href={`/kurum/ogrenci-durumu?donem=${donem.id}&durum=hepsi`} className="btn-secondary">
            Öğrenci durumu
          </Link>
        }
      />
      {donem.durum === 'arsiv' ? <Notice>Bu dönem arşivde: kayıtlar görüntülenir ama değiştirilemez.</Notice> : null}
      <Section title={`Sınıflar (${siniflar.length})`} />
      {siniflar.length === 0 ? (
        <Card>
          <EmptyState message="Bu dönemde sınıf yok." />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-divider bg-surface-muted text-xs font-semibold text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Sınıf</th>
                <th scope="col" className="px-4 py-3">Sınıf öğretmeni</th>
                <th scope="col" className="px-4 py-3 text-right">Öğrenci</th>
                <th scope="col" className="px-4 py-3 text-right">Ayrılan</th>
                <th scope="col" className="px-4 py-3 text-right">Devam</th>
                <th scope="col" className="px-4 py-3 text-right">Ders kaydı</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider tabular-nums">
              {siniflar.map((s) => (
                <tr key={s.id}>
                  <th scope="row" className="px-4 py-3 font-medium">{s.ad}</th>
                  <td className="px-4 py-3 text-muted">{s.ogretmen ?? '—'}</td>
                  <td className="px-4 py-3 text-right">{s.ogrenci}</td>
                  <td className="px-4 py-3 text-right">{s.ayrilan}</td>
                  <td className="px-4 py-3 text-right">{s.toplam ? `%${Math.round((s.geldi / s.toplam) * 100)}` : '—'}</td>
                  <td className="px-4 py-3 text-right">{s.ders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
