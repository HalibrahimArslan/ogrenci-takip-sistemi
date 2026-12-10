import Link from 'next/link';
import { Badge, Card, EmptyState, ListRow, PageHeader, type Tone } from '@/components/ui';
import { yoneticiGerekli } from '@/lib/oturum';
import { donemler, siniflar } from '@/lib/sorgular';
import { kisaTarih } from '@/lib/tarih';
import { durumListesi, filtreCoz, sorguMetni, type DurumSatiri, type Filtre, type Siralama } from './durumVerisi';

export const metadata = { title: 'Öğrenci durumu' };

const yuzde = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 1 });

function formatRate(rate: number | null): string {
  return rate === null ? '—' : yuzde.format(rate / 100);
}

function rateTone(rate: number): Tone {
  return rate >= 95 ? 'success' : rate >= 90 ? 'warning' : 'danger';
}

function RateBadge({ rate }: { rate: number | null }) {
  return rate === null ? <span className="text-muted">—</span> : <Badge tone={rateTone(rate)}>{formatRate(rate)}</Badge>;
}

/** Column header that sorts the table via the `sirala` query parameter. */
function SortHeader({ label, sort, filter, className = '' }: { label: string; sort: Siralama; filter: Filtre; className?: string }) {
  const isActive = filter.sirala === sort;
  // Name and class sort A→Z; rate sorts lowest first; absences sort highest first.
  const direction = sort === 'gelmedi' ? 'descending' : 'ascending';
  return (
    <th scope="col" className={`px-3 py-3 ${className}`} aria-sort={isActive ? direction : undefined}>
      <Link href={`/kurum/ogrenci-durumu${sorguMetni(filter, { sirala: sort })}`} className={`inline-flex items-center gap-1 hover:text-primary ${isActive ? 'text-ink' : ''}`}>
        {label}
        <span aria-hidden="true" className={isActive ? '' : 'opacity-0'}>
          {direction === 'ascending' ? '↑' : '↓'}
        </span>
      </Link>
    </th>
  );
}

function StatCard({ label, value, tone }: { label: string; value: string | number; tone?: 'danger' | 'warning' }) {
  const color = tone === 'danger' ? 'text-absent' : tone === 'warning' ? 'text-late' : 'text-ink';
  return (
    <Card className="px-4 py-3">
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className={`mt-1 text-2xl font-bold tabular-nums ${color}`}>{value}</div>
    </Card>
  );
}

function notificationBadge(r: DurumSatiri) {
  if (r.bildirildi === null) return <span className="text-muted">—</span>;
  return r.bildirildi ? <Badge tone="success">Bildirildi</Badge> : <Badge tone="warning">Bekliyor</Badge>;
}

export default async function StudentStatusPage({ searchParams }: PageProps<'/kurum/ogrenci-durumu'>) {
  await yoneticiGerekli();
  const filter = filtreCoz(await searchParams);
  const periods = donemler();
  const classrooms = siniflar(filter.donem.id);
  const rows = durumListesi(filter);

  const rates = rows.map((r) => r.oran).filter((o): o is number => o !== null);
  const averageRate = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null;
  const atRisk = rows.filter((r) => r.y >= 10).length;
  const withoutGuardian = rows.filter((r) => !r.veli_sayisi).length;
  const query = sorguMetni(filter);
  const isFiltered = sorguMetni(filter, { sirala: 'ad' }) !== '';
  const showInactive = filter.durum !== 'aktif';

  return (
    <>
      <PageHeader
        title="Öğrenci durumu"
        backHref="/kurum"
        subtitle={
          <>
            {filter.donem.ad} · {kisaTarih(filter.donem.baslangic)} – {kisaTarih(filter.donem.bitis)}
            {filter.donem.durum === 'arsiv' ? ' · Arşiv' : ''}
          </>
        }
        trailing={
          <a href={`/kurum/ogrenci-durumu/csv${query}`} className="btn-secondary" download>
            CSV indir
          </a>
        }
      />

      <form className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto]" role="search" aria-label="Öğrenci süz">
        <select name="donem" defaultValue={filter.donem.id} className="field" aria-label="Dönem">
          {periods.map((d) => (
            <option key={d.id} value={d.id}>
              {d.ad}
              {d.durum === 'aktif' ? ' (aktif)' : ''}
            </option>
          ))}
        </select>
        <select name="sinif" defaultValue={filter.sinifId || ''} className="field" aria-label="Sınıf">
          <option value="">Tüm sınıflar</option>
          {classrooms.map((s) => (
            <option key={s.id} value={s.id}>
              {s.ad}
            </option>
          ))}
        </select>
        <select name="durum" defaultValue={filter.durum} className="field" aria-label="Öğrenci durumu">
          <option value="aktif">Aktif öğrenciler</option>
          <option value="pasif">Pasif öğrenciler</option>
          <option value="hepsi">Tümü</option>
        </select>
        <select name="esik" defaultValue={filter.esik} className="field" aria-label="Devamsızlık">
          <option value="">Tüm devam durumları</option>
          <option value="5">5+ gün gelmedi</option>
          <option value="10">10+ gün gelmedi</option>
          <option value="oran90">Devam %90’ın altında</option>
        </select>
        <div className="col-span-2 sm:col-span-2 lg:col-span-1">
          <label htmlFor="q" className="sr-only">
            Ara
          </label>
          <input id="q" name="q" defaultValue={filter.q} className="field" placeholder="Ad, soyad veya öğrenci no" />
        </div>
        {filter.sirala !== 'ad' ? <input type="hidden" name="sirala" value={filter.sirala} /> : null}
        <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
          <button className="btn-primary flex-1 lg:flex-none">Uygula</button>
          {isFiltered ? (
            <Link href="/kurum/ogrenci-durumu" className="btn-text">
              Temizle
            </Link>
          ) : null}
        </div>
      </form>

      <section aria-label="Özet" className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        <StatCard label="Öğrenci" value={rows.length} />
        <StatCard label="Ortalama devam" value={formatRate(averageRate)} tone={averageRate !== null && averageRate < 90 ? 'danger' : undefined} />
        <StatCard label="10+ gün gelmedi" value={atRisk} tone={atRisk ? 'danger' : undefined} />
        <StatCard label="Velisi olmayan" value={withoutGuardian} tone={withoutGuardian ? 'warning' : undefined} />
      </section>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon="users"
            message={isFiltered ? 'Bu filtrelere uyan öğrenci yok.' : 'Bu dönemde kayıtlı öğrenci yok.'}
            action={isFiltered ? { label: 'Filtreleri temizle', href: '/kurum/ogrenci-durumu' } : undefined}
          />
        </Card>
      ) : (
        <>
          {/* Tablet and desktop: sortable table; phones get the card list below. */}
          <Card className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Öğrenci devam durumu, {filter.donem.ad}</caption>
              <thead className="border-b border-divider bg-surface-muted text-xs font-semibold text-muted">
                <tr>
                  <SortHeader label="Öğrenci" sort="ad" filter={filter} className="pl-4" />
                  <SortHeader label="Sınıf" sort="sinif" filter={filter} />
                  <th scope="col" className="px-2 py-3 text-right">
                    <abbr title="Geldi" className="no-underline">G</abbr>
                  </th>
                  <SortHeader label="Y" sort="gelmedi" filter={filter} className="text-right [&>a]:flex-row-reverse" />
                  <th scope="col" className="px-2 py-3 text-right">
                    <abbr title="Geç kaldı" className="no-underline">GK</abbr>
                  </th>
                  <th scope="col" className="px-2 py-3 text-right">
                    <abbr title="İzinli" className="no-underline">İ</abbr>
                  </th>
                  <SortHeader label="Devam" sort="oran" filter={filter} />
                  <th scope="col" className="px-3 py-3">Son devamsızlık</th>
                  <th scope="col" className="px-3 py-3">Bildirim</th>
                  <th scope="col" className="px-3 py-3 pr-4 text-right">Veli</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {rows.map((r) => (
                  <tr key={r.id} className="relative hover:bg-surface-muted">
                    <td className="py-3 pr-3 pl-4 font-medium">
                      <Link href={`/ogrenciler/${r.id}`} className="after:absolute after:inset-0">
                        {r.ad} {r.soyad}
                      </Link>
                      <span className="ml-2 text-xs font-normal text-muted tabular-nums">No {r.okul_no}</span>
                      {showInactive && !r.aktif ? (
                        <span className="ml-2">
                          <Badge tone="danger">Pasif</Badge>
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3">{r.sinif_adi}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{r.g}</td>
                    <td className={`px-2 py-3 text-right tabular-nums ${r.y ? 'font-semibold text-absent' : ''}`}>{r.y}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{r.gk}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{r.i}</td>
                    <td className="px-3 py-3 tabular-nums">
                      <RateBadge rate={r.oran} />
                    </td>
                    <td className="px-3 py-3 tabular-nums">{r.son_devamsizlik ? kisaTarih(r.son_devamsizlik) : <span className="text-muted">—</span>}</td>
                    <td className="px-3 py-3">{notificationBadge(r)}</td>
                    <td className="px-3 py-3 pr-4 text-right tabular-nums">{r.veli_sayisi ? r.veli_sayisi : <Badge tone="warning">Yok</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card className="overflow-hidden md:hidden">
            {rows.map((r) => (
              <ListRow
                key={r.id}
                href={`/ogrenciler/${r.id}`}
                title={`${r.ad} ${r.soyad}`}
                subtitle={[
                  r.sinif_adi,
                  `Devam ${formatRate(r.oran)}`,
                  r.y ? `${r.y} gün gelmedi` : null,
                  !r.veli_sayisi ? 'Velisi yok' : null,
                  showInactive && !r.aktif ? 'Pasif' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                trailing={<RateBadge rate={r.oran} />}
              />
            ))}
          </Card>
        </>
      )}
    </>
  );
}
