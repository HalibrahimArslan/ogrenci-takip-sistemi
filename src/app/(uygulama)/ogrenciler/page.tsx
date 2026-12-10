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
    ? hepsi<Ogrenci>(
        `SELECT o.*, s.ad AS sinif_adi FROM ogrenciler o JOIN siniflar s ON s.id = o.sinif_id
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
      <form className="mb-4 space-y-3" role="search">
        <div className="flex gap-2">
          <label htmlFor="q" className="sr-only">
            Ara
          </label>
          <input id="q" name="q" defaultValue={q} className="field" placeholder={yonetici ? 'Ad, soyad, öğrenci no veya TC son 4 hane' : 'Ad, soyad veya öğrenci no'} />
          <button className="btn-secondary">Ara</button>
        </div>
        {siniflar.length > 1 || yonetici ? (
          <div className="flex flex-wrap gap-2">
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
          <Card className="overflow-hidden">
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
