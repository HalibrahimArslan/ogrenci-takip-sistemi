import Link from 'next/link';
import { PeriodForm } from '@/components/PeriodForm';
import { Badge, Card, Icon, ListRow, Notice, PageHeader, Section } from '@/components/ui';
import { yoneticiGerekli } from '@/lib/session';
import { aktifDonem, donemler } from '@/lib/queries';
import { kisaTarih } from '@/lib/date';

export const metadata = { title: 'Dönemler' };

export default async function PeriodsPage({ searchParams }: PageProps<'/admin/periods'>) {
  await yoneticiGerekli();
  const sp = await searchParams;
  const aktif = aktifDonem();
  const liste = donemler();
  return (
    <div>
      <PageHeader
        title="Dönemler"
        subtitle="Sınıflar, yoklama, ders kayıtları ve duyurular aktif döneme bağlıdır."
        backHref="/admin"
        trailing={
          <Link href="/admin/periods/yeni" className="btn-primary">
            <Icon name="plus" /> <span className="hidden sm:inline">Yeni döneme geç</span>
          </Link>
        }
      />
      {sp.gecis ? (
        <div className="mb-4">
          <Notice tone="success">Yeni döneme geçildi. Önceki dönem arşive alındı.</Notice>
        </div>
      ) : null}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-x-8">
        <section aria-label="Aktif dönem">
          <Section title="Aktif dönem" />
          <Card className="p-4 lg:p-5">
            <PeriodForm key={`${aktif.id}-${aktif.ad}`} period={aktif} />
          </Card>
        </section>
        <section aria-label="Tüm dönemler">
          <Section title={`Tüm dönemler (${liste.length})`} />
          <Card className="overflow-hidden">
            {liste.map((d) => (
              <ListRow
                key={d.id}
                href={`/admin/periods/${d.id}`}
                title={d.ad}
                subtitle={`${kisaTarih(d.baslangic)} – ${kisaTarih(d.bitis)} · ${d.sinif_sayisi} sınıf · ${d.ogrenci_sayisi} öğrenci`}
                trailing={d.durum === 'aktif' ? <Badge tone="success">Aktif</Badge> : <Badge>Arşiv</Badge>}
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
