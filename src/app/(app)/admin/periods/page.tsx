import Link from 'next/link';
import { PeriodForm } from '@/components/PeriodForm';
import { Badge, Card, Icon, ListRow, Notice, PageHeader, Section } from '@/components/ui';
import { requireAdmin } from '@/lib/session';
import { getActivePeriod, listPeriods } from '@/lib/queries';
import { formatShortDate } from '@/lib/date';

export const metadata = { title: 'Dönemler' };

export default async function PeriodsPage({ searchParams }: PageProps<'/admin/periods'>) {
  await requireAdmin();
  const sp = await searchParams;
  const isActive = getActivePeriod();
  const rows = listPeriods();
  return (
    <div>
      <PageHeader
        title="Dönemler"
        subtitle="Sınıflar, yoklama, ders kayıtları ve duyurular aktif döneme bağlıdır."
        backHref="/admin"
        trailing={
          <Link href="/admin/periods/new" className="btn-primary">
            <Icon name="plus" /> <span className="hidden sm:inline">Yeni döneme geç</span>
          </Link>
        }
      />
      {sp.rollover ? (
        <div className="mb-4">
          <Notice tone="success">Yeni döneme geçildi. Önceki dönem arşive alındı.</Notice>
        </div>
      ) : null}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-x-8">
        <section aria-label="Aktif dönem">
          <Section title="Aktif dönem" />
          <Card className="p-4 lg:p-5">
            <PeriodForm key={`${isActive.id}-${isActive.name}`} period={isActive} />
          </Card>
        </section>
        <section aria-label="Tüm dönemler">
          <Section title={`Tüm dönemler (${rows.length})`} />
          <Card className="overflow-hidden">
            {rows.map((d) => (
              <ListRow
                key={d.id}
                href={`/admin/periods/${d.id}`}
                title={d.name}
                subtitle={`${formatShortDate(d.startDate)} – ${formatShortDate(d.endDate)} · ${d.classroomCount} sınıf · ${d.studentCount} öğrenci`}
                trailing={d.status === 'active' ? <Badge tone="success">Aktif</Badge> : <Badge>Arşiv</Badge>}
              />
            ))}
          </Card>
          <p className="mt-3 text-sm text-muted">
            Arşivdeki dönemler silinmez; sınıfları, yoklamaları ve ders kayıtları görüntülenebilir ama değiştirilemez.
          </p>
        </section>
      </div>
    </div>
  );
}
