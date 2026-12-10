import Link from 'next/link';
import { EmptyState, Icon, Card, Badge, PageHeader, ListRow } from '@/components/ui';
import { hepsi } from '@/lib/db';
import { maskeTc } from '@/lib/dogrulama';
import { kullaniciGerekli } from '@/lib/oturum';
import { yetkiliSiniflar } from '@/lib/sorgular';
import type { Ogrenci } from '@/lib/tipler';

export const metadata = { title: 'Öğrenciler' };

export default async function StudentsPage({ searchParams }: PageProps<'/ogrenciler'>) {
  const k = await kullaniciGerekli();
  const yonetici = k.rol === 'yonetici';
  const sp = await searchParams;
  const q = (typeof sp.q === 'string' ? sp.q : '').trim();
  const sinif = Number(sp.sinif) || 0;
  const pasif = yonetici && sp.durum === 'pasif';

  const siniflar = yetkiliSiniflar(k);
  const idler = siniflar.map((s) => s.id).filter((id) => !sinif || id === sinif);
  const ogrenciler = idler.length
    ? hepsi<Ogrenci & { veli_sayisi: number }>(
        `SELECT o.*, s.ad AS sinif_adi, (SELECT COUNT(*) FROM ogrenci_veli ov WHERE ov.ogrenci_id = o.id) AS veli_sayisi
         FROM ogrenciler o JOIN siniflar s ON s.id = o.sinif_id
         WHERE o.sinif_id IN (${idler.map(() => '?').join(',')}) AND o.aktif = ?
         ORDER BY s.ad, CAST(o.okul_no AS INTEGER), o.ad`,
        ...idler,
        pasif ? 0 : 1,
      )
    : [];
  const ara = q.toLocaleLowerCase('tr');
  const liste = ogrenciler.filter(
    (o) => !ara || `${o.ad} ${o.soyad}`.toLocaleLowerCase('tr').includes(ara) || o.okul_no === ara || (yonetici && ara.length >= 4 && o.tc.endsWith(ara)),
  );

  return (
    <>
      <PageHeader
        title="Öğrenciler"
        trailing={
          yonetici && siniflar.length ? (
            <Link href="/ogrenciler/yeni" className="btn-primary">
              <Icon name="plus" /> <span className="hidden sm:inline">Öğrenci ekle</span>
            </Link>
          ) : undefined
        }
      />
      <form className="mb-4 space-y-3 md:flex md:items-center md:gap-2 md:space-y-0" role="search">
        <div className="flex gap-2 md:flex-1">
          <label htmlFor="q" className="sr-only">
            Ara
          </label>
          <input id="q" name="q" defaultValue={q} className="field" placeholder={yonetici ? 'Ad, soyad, no veya TC son 4 hane' : 'Ad, soyad veya öğrenci no'} />
          <button className="btn-secondary md:hidden">Ara</button>
        </div>
        {siniflar.length > 1 || yonetici ? (
          <div className="flex flex-wrap gap-2 md:flex-nowrap">
            {siniflar.length > 1 ? (
              <select name="sinif" defaultValue={sinif || ''} className="field w-auto min-w-32" aria-label="Sınıf">
                <option value="">Tüm sınıflar</option>
                {siniflar.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.ad}
                  </option>
                ))}
              </select>
            ) : null}
            {yonetici ? (
              <select name="durum" defaultValue={pasif ? 'pasif' : 'aktif'} className="field w-auto min-w-32" aria-label="Durum">
                <option value="aktif">Aktif</option>
                <option value="pasif">Pasif</option>
              </select>
            ) : null}
          </div>
        ) : null}
        <button className="btn-secondary hidden md:inline-flex">Ara</button>
      </form>

      {siniflar.length === 0 ? (
        <Card>
          <EmptyState
            message={yonetici ? 'Önce bir sınıf ekleyin.' : 'Size atanmış sınıf yok. Kurum yöneticinize başvurun.'}
            action={yonetici ? { label: 'Sınıf ekle', href: '/kurum/siniflar' } : undefined}
          />
        </Card>
      ) : liste.length === 0 ? (
        <Card>
          <EmptyState
            message={q ? `'${q}' ile eşleşen öğrenci yok.` : 'Henüz öğrenci eklenmedi.'}
            action={yonetici && !q ? { label: 'İlk öğrenciyi ekle', href: '/ogrenciler/yeni' } : undefined}
            icon="users"
          />
        </Card>
      ) : (
        <>
          <p className="mb-2 text-xs text-muted">{liste.length} öğrenci</p>
          {/* Tablet and desktop: a scannable table; phones keep the compact list below. */}
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-divider bg-surface-muted text-xs font-semibold text-muted">
                <tr>
                  <th scope="col" className="w-20 px-4 py-3">No</th>
                  <th scope="col" className="px-4 py-3">Ad soyad</th>
                  <th scope="col" className="px-4 py-3">Sınıf</th>
                  <th scope="col" className="hidden px-4 py-3 lg:table-cell">Gittiği okul</th>
                  {yonetici ? <th scope="col" className="px-4 py-3">TC kimlik no</th> : null}
                  <th scope="col" className="px-4 py-3 text-right">Veli</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {liste.map((o) => (
                  <tr key={o.id} className="relative hover:bg-surface-muted">
                    <td className="px-4 py-3 text-muted tabular-nums">{o.okul_no}</td>
                    <td className="px-4 py-3 font-medium">
                      <Link href={`/ogrenciler/${o.id}`} className="after:absolute after:inset-0">
                        {o.ad} {o.soyad}
                      </Link>
                      {pasif ? (
                        <span className="ml-2">
                          <Badge tone="danger">Pasif</Badge>
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{o.sinif_adi}</td>
                    <td className="hidden max-w-56 truncate px-4 py-3 text-muted lg:table-cell">{o.okul}</td>
                    {yonetici ? <td className="px-4 py-3 text-muted tabular-nums">{maskeTc(o.tc)}</td> : null}
                    <td className="px-4 py-3 text-right tabular-nums">
                      {o.veli_sayisi ? o.veli_sayisi : <Badge tone="warning">Yok</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card className="overflow-hidden md:hidden">
            {liste.map((o) => (
              <ListRow
                key={o.id}
                href={`/ogrenciler/${o.id}`}
                title={`${o.ad} ${o.soyad}`}
                subtitle={[o.sinif_adi, `No ${o.okul_no}`, yonetici ? maskeTc(o.tc) : null].filter(Boolean).join(' · ')}
                trailing={pasif ? <Badge tone="danger">Pasif</Badge> : undefined}
              />
            ))}
          </Card>
        </>
      )}
    </>
  );
}
