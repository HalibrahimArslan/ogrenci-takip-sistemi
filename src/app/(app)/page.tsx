import Link from 'next/link';
import type { ReactNode } from 'react';
import { Section, EmptyState, Card, Badge, Icon, ListRow, type IconName } from '@/components/ui';
import { kullaniciGerekli, kurumAdi } from '@/lib/session';
import { aktifDonem, dersKayitlari, gelmeyenler, gunOzeti, yetkiliSiniflar, type SinifOzeti } from '@/lib/queries';
import { bugun, selamla, uzunTarih } from '@/lib/date';

export default async function HomePage() {
  const k = await kullaniciGerekli();
  const yonetici = k.rol === 'yonetici';
  const tarih = bugun();
  const siniflar = yetkiliSiniflar(k);
  const ozet = gunOzeti(tarih, siniflar);
  const yoklar = gelmeyenler(tarih, yonetici ? undefined : siniflar.map((s) => s.id));
  const dersler = dersKayitlari(yonetici ? undefined : k.id).filter((d) => d.tarih === tarih);
  const alinmayan = ozet.filter((o) => !o.alindi && o.sinif.ogrenci_sayisi > 0);
  const bekleyen = ozet.reduce((t, o) => t + o.bildirimBekleyen, 0);
  const yoklamaliSinif = ozet.filter((o) => o.sinif.ogrenci_sayisi > 0).length;
  // Classes still waiting for attendance come first, so the admin's next job is at the top.
  const sirali = [...ozet].sort((a, b) => Number(a.alindi) - Number(b.alindi));
  const ilkBekleyenSinif = ozet.find((o) => o.bildirimBekleyen > 0)?.sinif.id;

  return (
    <>
      <div className="mb-4 md:mb-6">
        <p className="text-sm text-muted">
          <span className="md:hidden">{kurumAdi()} · </span>
          {uzunTarih(tarih)} · {aktifDonem().ad}
        </p>
        <h1 className="text-2xl/8 font-bold md:text-[1.75rem]/9">{`${selamla()}, ${k.ad}`}</h1>
      </div>

      {yonetici ? (
        <Card className="grid grid-cols-1 divide-y divide-divider sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <SummaryItem
            label="Yoklama"
            value={yoklamaliSinif - alinmayan.length}
            total={`/ ${yoklamaliSinif} sınıf alındı`}
            state={alinmayan.length ? 'attention' : 'ok'}
            action={alinmayan.length ? { label: `${alinmayan.length} sınıf bekliyor`, href: '#sinif-yoklamalari' } : undefined}
          />
          <SummaryItem label="Bugün devamsız" value={yoklar.length} total="öğrenci" state={yoklar.length ? 'alert' : 'ok'} />
          <SummaryItem
            label="Veli bildirimi"
            value={bekleyen}
            total="bekliyor"
            state={bekleyen ? 'attention' : 'ok'}
            action={bekleyen ? { label: 'Bildirim gönder', href: `/notify/absence?sinif=${ilkBekleyenSinif}&tarih=${tarih}` } : undefined}
          />
        </Card>
      ) : null}

      {/* Wide screens: attendance on the left, today's absentees and lessons on the right. */}
      <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-x-8">
      <section id="sinif-yoklamalari" aria-label={yonetici ? 'Sınıfların yoklaması' : 'Yoklama'} className="scroll-mt-24">
      <Section title={yonetici ? 'Sınıfların yoklaması' : 'Yoklama'} />
      {ozet.length === 0 ? (
        <Card>
          <EmptyState
            message={yonetici ? 'Henüz sınıf eklenmedi.' : 'Size atanmış sınıf yok. Kurum yöneticinize başvurun.'}
            action={yonetici ? { label: 'Sınıf ekle', href: '/admin/classes' } : undefined}
          />
        </Card>
      ) : yonetici ? (
        <Card className="overflow-hidden">
          {sirali.map((o) => (
            <ListRow
              key={o.sinif.id}
              href={`/attendance/${o.sinif.id}?tarih=${tarih}`}
              title={o.sinif.ad}
              subtitle={`${o.sinif.ogretmen_adi ?? 'Sınıf öğretmeni yok'} · ${o.sinif.ogrenci_sayisi} öğrenci`}
              trailing={
                o.alindi ? (
                  <AttendanceBadge summary={o} />
                ) : (
                  <Link href={`/attendance/${o.sinif.id}?tarih=${tarih}`} className="btn-secondary min-h-10 px-3 text-sm">
                    Yoklama al
                  </Link>
                )
              }
            />
          ))}
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {ozet.map((o) => (
            <Card key={o.sinif.id} className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">{o.sinif.ad} yoklaması</h3>
                <AttendanceBadge summary={o} />
              </div>
              <p className="text-sm text-muted">{o.sinif.ogrenci_sayisi} öğrenci · Sınıf öğretmenisiniz</p>
              <Link href={`/attendance/${o.sinif.id}?tarih=${tarih}`} className={o.alindi ? 'btn-secondary' : 'btn-primary'}>
                {o.alindi ? 'Yoklamayı düzenle' : 'Yoklama al'}
              </Link>
              {o.bildirimBekleyen > 0 ? (
                <Link href={`/notify/absence?sinif=${o.sinif.id}&tarih=${tarih}`} className="btn-text">
                  {o.bildirimBekleyen} öğrencinin velisine bildirim gönder
                </Link>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      </section>

      <div className="mt-6 space-y-4">
        <Panel title="Bugün gelmeyenler" count={yoklar.length}>
          {yoklar.length === 0 ? (
            <PanelEmpty icon="users">Bugün devamsız öğrenci yok.</PanelEmpty>
          ) : (
            yoklar.map((g) => (
              <ListRow
                key={g.id}
                href={`/students/${g.id}`}
                title={`${g.ad} ${g.soyad}`}
                subtitle={g.sinif_adi}
                trailing={
                  g.bildirim > 0 ? (
                    <Badge tone="success">Bildirildi</Badge>
                  ) : (
                    <Link href={`/notify/absence?sinif=${g.sinif_id}&tarih=${tarih}`} className="rounded-full">
                      <Badge tone="warning">Bildirim bekliyor</Badge>
                    </Link>
                  )
                }
              />
            ))
          )}
        </Panel>

        <Panel
          title={yonetici ? 'Bugün girilen dersler' : 'Bugünkü ders kayıtlarım'}
          count={dersler.length}
          action={
            <Link href="/lessons/new" className="btn-text min-h-9 text-sm">
              <Icon name="plus" className="size-4" />
              Ders kaydı
            </Link>
          }
        >
          {dersler.length === 0 ? (
            <PanelEmpty icon="book">Bugün girilmiş ders kaydı yok.</PanelEmpty>
          ) : (
            dersler.map((d) => (
              <ListRow key={d.id} href={`/lessons/${d.id}`} title={`${d.ders_adi} · ${d.sinif_adi}`} subtitle={`${d.ders_saati}. ders · ${d.konu}`} />
            ))
          )}
        </Panel>
      </div>
      </div>
    </>
  );
}

const STATE_DOT = { ok: 'bg-present', attention: 'bg-late', alert: 'bg-absent' } as const;

/** One cell of the admin's "today" strip: a count, its context and, when there is work, the next step. */
function SummaryItem({
  label,
  value,
  total,
  state,
  action,
}: {
  label: string;
  value: number;
  total: string;
  state: keyof typeof STATE_DOT;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 sm:block sm:px-5 sm:py-4">
      <div>
        <div className="flex items-center gap-2 text-sm font-medium text-muted">
          <span aria-hidden="true" className={`size-2 rounded-full ${STATE_DOT[state]}`} />
          {label}
        </div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-2xl/8 font-bold text-ink tabular-nums">{value}</span>
          <span className="text-sm text-muted">{total}</span>
        </div>
      </div>
      {action ? (
        <Link href={action.href} className="btn-text -mx-2 min-h-9 shrink-0 text-sm sm:mt-1">
          {action.label}
          <Icon name="chevronRight" className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

/** Side-column card with its heading inside, so empty states stay anchored instead of floating. */
function Panel({ title, count, action, children }: { title: string; count: number; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex min-h-12 items-center justify-between gap-2 border-b border-divider pr-2 pl-4">
        <h2 className="text-base font-semibold text-ink">
          {title}
          {count ? <span className="ml-1.5 font-normal text-muted tabular-nums">{count}</span> : null}
        </h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

function PanelEmpty({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 px-4 py-4 text-sm text-muted">
      <Icon name={icon} className="size-4 shrink-0" />
      {children}
    </p>
  );
}

function AttendanceBadge({ summary: o }: { summary: SinifOzeti }) {
  if (!o.alindi) return <Badge tone="warning">Alınmadı</Badge>;
  return <Badge tone="success">{o.gelmeyen ? `Alındı · ${o.gelmeyen} devamsız` : 'Alındı'}</Badge>;
}
