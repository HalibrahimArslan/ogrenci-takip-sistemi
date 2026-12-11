import Link from 'next/link';
import { Badge, Card, EmptyState, Icon, ListRow, PageHeader, type Tone } from '@/components/ui';
import { requireAdmin } from '@/lib/session';
import { listPeriods, listClassrooms } from '@/lib/queries';
import { formatShortDate } from '@/lib/date';
import { Pagination } from '@/components/Pagination';
import { paginate, parsePage } from '@/lib/pagination';
import { listStatusRows, parseFilters, buildQueryString, type StatusRow, type Filters, type SortOrder } from './studentStatusData';

export const metadata = { title: 'Öğrenci durumu' };

const percentFormat = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 1 });

function formatRate(rate: number | null): string {
  return rate === null ? '—' : percentFormat.format(rate / 100);
}

function rateTone(rate: number): Tone {
  return rate >= 95 ? 'success' : rate >= 90 ? 'warning' : 'danger';
}

function RateBadge({ rate }: { rate: number | null }) {
  return rate === null ? <span className="text-muted">—</span> : <Badge tone={rateTone(rate)}>{formatRate(rate)}</Badge>;
}

/** Column header that sorts the table via the `sirala` query parameter. */
function SortHeader({ label, sort, filter, className = '' }: { label: string; sort: SortOrder; filter: Filters; className?: string }) {
  const isActive = filter.sort === sort;
  // Name and class sort A→Z; rate sorts lowest first; absences sort highest first.
  const direction = sort === 'absences' ? 'descending' : 'ascending';
  return (
    <th scope="col" className={`px-3 py-3 ${className}`} aria-sort={isActive ? direction : undefined}>
      <Link href={`/admin/student-status${buildQueryString(filter, { sort: sort })}`} className={`inline-flex items-center gap-1 hover:text-primary ${isActive ? 'text-ink' : ''}`}>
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

function notificationBadge(r: StatusRow) {
  if (r.wasNotified === null) return <span className="text-muted">—</span>;
  return r.wasNotified ? <Badge tone="success">Bildirildi</Badge> : <Badge tone="warning">Bekliyor</Badge>;
}

export default async function StudentStatusPage({ searchParams }: PageProps<'/admin/student-status'>) {
  await requireAdmin();
  const sp = await searchParams;
  const filter = parseFilters(sp);
  const periods = listPeriods();
  const classrooms = listClassrooms(filter.period.id);
  const rows = listStatusRows(filter);
  // Summary cards and CSV cover every matching row; only the list below is paged.
  const { items, pageInfo } = paginate(rows, parsePage(sp.page));

  const rates = rows.map((r) => r.rate).filter((o): o is number => o !== null);
  const averageRate = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null;
  const atRisk = rows.filter((r) => r.absentCount >= 10).length;
  const withoutGuardian = rows.filter((r) => !r.guardianCount).length;
  const query = buildQueryString(filter);
  const isFiltered = buildQueryString(filter, { sort: 'name' }) !== '';
  const showInactive = filter.status !== 'active';
  const activeFilters = [filter.period.status !== 'active', filter.classroomId > 0, filter.status !== 'active', filter.threshold !== ''].filter(Boolean).length;

  return (
    <>
      <PageHeader
        title="Öğrenci durumu"
        backHref="/admin"
        subtitle={
          <>
            {filter.period.name} · {formatShortDate(filter.period.startDate)} – {formatShortDate(filter.period.endDate)}
            {filter.period.status === 'archived' ? ' · Arşiv' : ''}
          </>
        }
        trailing={
          <a href={`/admin/student-status/csv${query}`} className="btn-secondary" download>
            CSV indir
          </a>
        }
      />

      {/* Phones and tablets: search row first; the four selects sit behind a "Filtreler" toggle on phones (CSS only).
          Desktop (lg): one row — selects, search, apply. */}
      <form
        className="mb-4 flex flex-col gap-2 lg:grid lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.4fr)_auto] lg:items-center"
        role="search"
        aria-label="Öğrenci süz"
      >
        <div className="flex gap-2 lg:contents">
          <div className="min-w-0 flex-1 lg:order-5">
            <label htmlFor="q" className="sr-only">
              Ara
            </label>
            <input id="q" name="q" type="search" defaultValue={filter.q} className="field" placeholder="Ad, soyad veya öğrenci no" />
          </div>
          <div className="flex shrink-0 items-center gap-1 lg:order-6">
            <button className="btn-primary px-5">Uygula</button>
            {isFiltered ? (
              <Link href="/admin/student-status" className="btn-text hidden sm:inline-flex">
                Temizle
              </Link>
            ) : null}
          </div>
        </div>

        <input id="filtreler" type="checkbox" className="peer sr-only" aria-controls="filtre-alanlari" />
        <label
          htmlFor="filtreler"
          className="flex min-h-11 cursor-pointer items-center justify-between rounded-field px-1 text-sm font-semibold text-primary select-none peer-focus-visible:outline-2 peer-focus-visible:outline-primary md:hidden [&>svg]:transition-transform peer-checked:[&>svg]:rotate-180"
        >
          <span>
            Filtreler
            {activeFilters ? <span className="font-normal text-muted"> · {activeFilters} seçili</span> : null}
          </span>
          <Icon name="chevronDown" className="size-5" />
        </label>

        <div id="filtre-alanlari" className="hidden grid-cols-1 gap-2 peer-checked:grid sm:grid-cols-2 md:grid md:grid-cols-4 lg:contents">
          <select name="period" defaultValue={filter.period.id} className="field" aria-label="Dönem">
            {periods.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
                {d.status === 'active' ? ' (aktif)' : ''}
              </option>
            ))}
          </select>
          <select name="class" defaultValue={filter.classroomId || ''} className="field" aria-label="Sınıf">
            <option value="">Tüm sınıflar</option>
            {classrooms.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select name="status" defaultValue={filter.status} className="field" aria-label="Öğrenci durumu">
            <option value="active">Aktif öğrenciler</option>
            <option value="inactive">Pasif öğrenciler</option>
            <option value="all">Tümü</option>
          </select>
          <select name="threshold" defaultValue={filter.threshold} className="field" aria-label="Devamsızlık">
            <option value="">Tüm devam durumları</option>
            <option value="5">5+ gün gelmedi</option>
            <option value="10">10+ gün gelmedi</option>
            <option value="under_90">Devam %90’ın altında</option>
          </select>
          {isFiltered ? (
            <Link href="/admin/student-status" className="btn-text justify-self-start sm:hidden">
              Filtreleri temizle
            </Link>
          ) : null}
        </div>
        {filter.sort !== 'name' ? <input type="hidden" name="sirala" value={filter.sort} /> : null}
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
            action={isFiltered ? { label: 'Filtreleri temizle', href: '/admin/student-status' } : undefined}
          />
        </Card>
      ) : (
        <>
          {/* Desktop: sortable table; phones and tablets get the card list below. */}
          <Card className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Öğrenci devam durumu, {filter.period.name}</caption>
              <thead className="border-b border-divider bg-surface-muted text-xs font-semibold text-muted">
                <tr>
                  <SortHeader label="Öğrenci" sort="name" filter={filter} className="pl-4" />
                  <SortHeader label="Sınıf" sort="class" filter={filter} />
                  <th scope="col" className="px-2 py-3 text-right">
                    <abbr title="Geldi" className="no-underline">G</abbr>
                  </th>
                  <SortHeader label="Y" sort="absences" filter={filter} className="text-right [&>a]:flex-row-reverse" />
                  <th scope="col" className="px-2 py-3 text-right">
                    <abbr title="Geç kaldı" className="no-underline">GK</abbr>
                  </th>
                  <th scope="col" className="px-2 py-3 text-right">
                    <abbr title="İzinli" className="no-underline">İ</abbr>
                  </th>
                  <SortHeader label="Devam" sort="rate" filter={filter} />
                  <th scope="col" className="px-3 py-3">Son devamsızlık</th>
                  <th scope="col" className="px-3 py-3">Bildirim</th>
                  <th scope="col" className="px-3 py-3 pr-4 text-right">Veli</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {items.map((r) => (
                  <tr key={r.id} className="relative hover:bg-surface-muted">
                    <td className="py-3 pr-3 pl-4 font-medium whitespace-nowrap">
                      <Link href={`/students/${r.id}`} className="after:absolute after:inset-0">
                        {r.firstName} {r.lastName}
                      </Link>
                      <span className="ml-2 text-xs font-normal text-muted tabular-nums">No {r.studentNumber}</span>
                      {showInactive && !r.isActive ? (
                        <span className="ml-2">
                          <Badge tone="danger">Pasif</Badge>
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3">{r.classroomName}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{r.presentCount}</td>
                    <td className={`px-2 py-3 text-right tabular-nums ${r.absentCount ? 'font-semibold text-absent' : ''}`}>{r.absentCount}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{r.lateCount}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{r.excusedCount}</td>
                    <td className="px-3 py-3 tabular-nums">
                      <RateBadge rate={r.rate} />
                    </td>
                    <td className="px-3 py-3 tabular-nums">{r.lastAbsence ? formatShortDate(r.lastAbsence) : <span className="text-muted">—</span>}</td>
                    <td className="px-3 py-3">{notificationBadge(r)}</td>
                    <td className="px-3 py-3 pr-4 text-right tabular-nums">{r.guardianCount ? r.guardianCount : <Badge tone="warning">Yok</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card className="overflow-hidden lg:hidden">
            {items.map((r) => (
              <ListRow
                key={r.id}
                href={`/students/${r.id}`}
                title={`${r.firstName} ${r.lastName}`}
                subtitle={[
                  r.classroomName,
                  r.absentCount ? `${r.absentCount} gün gelmedi` : null,
                  !r.guardianCount ? 'Velisi yok' : null,
                  showInactive && !r.isActive ? 'Pasif' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                trailing={<RateBadge rate={r.rate} />}
              />
            ))}
          </Card>
          <Pagination pageInfo={pageInfo} path="/admin/student-status" searchParams={sp} noun="öğrenci" />
        </>
      )}
    </>
  );
}
