import Link from 'next/link';
import { EmptyState, Icon, Card, PageHeader, ListRow } from '@/components/ui';
import { kullaniciGerekli } from '@/lib/oturum';
import { dersKayitlari, siniflar } from '@/lib/sorgular';
import { kisaTarih, uzunTarih } from '@/lib/tarih';
import type { DersKaydi } from '@/lib/tipler';

export const metadata = { title: 'Dersler' };

export default async function LessonsPage({ searchParams }: PageProps<'/dersler'>) {
  const k = await kullaniciGerekli();
  const yonetici = k.rol === 'yonetici';
  const sinif = Number((await searchParams).sinif) || 0;
  const liste = dersKayitlari(yonetici ? undefined : k.id).filter((d) => !sinif || d.sinif_id === sinif);
  const gruplar = new Map<string, DersKaydi[]>();
  liste.forEach((d) => gruplar.set(d.tarih, [...(gruplar.get(d.tarih) ?? []), d]));
  const tumSiniflar = yonetici ? siniflar() : [];

  return (
    <>
      <PageHeader
        title="Dersler"
        subtitle="İşlenen konu ve ödev kayıtları"
        trailing={
          <Link href="/dersler/yeni" className="btn-primary">
            <Icon name="plus" /> <span className="hidden sm:inline">Ders kaydı</span>
          </Link>
        }
      />
      {tumSiniflar.length > 1 ? (
        <form className="mb-4 flex gap-2">
          <select name="sinif" defaultValue={sinif || ''} className="field w-auto min-w-36" aria-label="Sınıf">
            <option value="">Tüm sınıflar</option>
            {tumSiniflar.map((s) => (
              <option key={s.id} value={s.id}>
                {s.ad}
              </option>
            ))}
          </select>
          <button className="btn-secondary">Göster</button>
        </form>
      ) : null}
      {liste.length === 0 ? (
        <Card>
          <EmptyState message="Henüz ders kaydı yok. Derste işlenen konuyu ve ödevi buradan girebilirsiniz." icon="book" action={{ label: 'Ders kaydı ekle', href: '/dersler/yeni' }} />
        </Card>
      ) : (
        <>
        {/* Tablet and desktop: one table, newest first. */}
        <Card className="hidden overflow-hidden md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-divider bg-surface-muted text-xs font-semibold text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Tarih</th>
                <th scope="col" className="px-4 py-3">Saat</th>
                <th scope="col" className="px-4 py-3">Ders</th>
                <th scope="col" className="px-4 py-3">Sınıf</th>
                <th scope="col" className="px-4 py-3">Konu</th>
                <th scope="col" className="hidden px-4 py-3 lg:table-cell">Ödev</th>
                {yonetici ? <th scope="col" className="hidden px-4 py-3 xl:table-cell">Öğretmen</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {liste.map((d) => (
                <tr key={d.id} className="relative hover:bg-surface-muted">
                  <td className="px-4 py-3 whitespace-nowrap text-muted tabular-nums">{kisaTarih(d.tarih)}</td>
                  <td className="px-4 py-3 text-muted tabular-nums">{d.ders_saati}.</td>
                  <td className="px-4 py-3 font-medium">
                    <Link href={`/dersler/${d.id}`} className="after:absolute after:inset-0">
                      {d.ders_adi}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{d.sinif_adi}</td>
                  <td className="max-w-64 px-4 py-3">
                    <span className="line-clamp-2">{d.konu}</span>
                  </td>
                  <td className="hidden max-w-64 px-4 py-3 text-muted lg:table-cell">
                    <span className="line-clamp-2">{d.odev ?? '—'}</span>
                  </td>
                  {yonetici ? <td className="hidden px-4 py-3 whitespace-nowrap text-muted xl:table-cell">{d.ogretmen_adi}</td> : null}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <div className="space-y-3 md:hidden">
          {[...gruplar.entries()].map(([tarih, kayitlar]) => (
            <Card key={tarih} className="overflow-hidden">
              <h2 className="px-4 pt-3 text-sm font-medium text-muted">{uzunTarih(tarih)}</h2>
              {kayitlar.map((d) => (
                <ListRow
                  key={d.id}
                  href={`/dersler/${d.id}`}
                  title={`${d.ders_saati}. ders · ${d.ders_adi} · ${d.sinif_adi}`}
                  subtitle={[d.konu, d.odev ? `Ödev: ${d.odev}` : null, yonetici ? d.ogretmen_adi : null].filter(Boolean).join(' · ')}
                />
              ))}
            </Card>
          ))}
        </div>
        </>
      )}
    </>
  );
}
