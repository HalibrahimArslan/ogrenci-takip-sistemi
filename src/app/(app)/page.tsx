import Link from 'next/link';
import { Notice, Section, EmptyState, Card, Badge, ListRow } from '@/components/ui';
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

  return (
    <>
      <div className="mb-4 md:mb-6">
        <p className="text-sm text-muted">
          {uzunTarih(tarih)} · {aktifDonem().ad}
        </p>
        <h1 className="text-2xl/8 font-bold md:text-[1.75rem]/9">{yonetici ? kurumAdi() : `${selamla()}, ${k.ad}`}</h1>
      </div>

      {yonetici ? (
        <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:gap-4">
          <StatCard value={yoklar.length} label="Bugün devamsız" colorClass="text-absent" />
          <StatCard value={alinmayan.length} label="Yoklaması alınmadı" colorClass="text-late" />
          <StatCard value={bekleyen} label="Bildirim bekleyen" colorClass="text-primary" />
        </div>
      ) : null}

      {/* Wide screens: attendance on the left, today's absentees and lessons on the right. */}
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8">
      <section aria-label={yonetici ? 'Sınıfların yoklaması' : 'Yoklama'}>
      <Section title={yonetici ? 'Sınıfların yoklaması' : 'Yoklama'} />
      {ozet.length === 0 ? (
        <Card>
          <EmptyState
            message={yonetici ? 'Henüz sınıf eklenmedi.' : 'Size atanmış sınıf yok. Kurum yöneticinize başvurun.'}
            action={yonetici ? { label: 'Sınıf ekle', href: '/admin/classes' } : undefined}
          />
        </Card>
      ) : yonetici ? (
        <div className="space-y-3">
          {alinmayan.length === 0 ? <Notice tone="success">Tüm sınıfların yoklaması alındı.</Notice> : null}
          <Card className="overflow-hidden">
            {ozet.map((o) => (
              <ListRow
                key={o.sinif.id}
                href={`/attendance/${o.sinif.id}?tarih=${tarih}`}
                title={o.sinif.ad}
                subtitle={`${o.sinif.ogretmen_adi ?? 'Sınıf öğretmeni yok'} · ${o.sinif.ogrenci_sayisi} öğrenci`}
                trailing={<AttendanceBadge summary={o} />}
              />
            ))}
          </Card>
        </div>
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

      <Section title="Bugün gelmeyenler" />
      {yoklar.length === 0 ? (
        <p className="text-sm text-muted">Bugün devamsız öğrenci yok.</p>
      ) : (
        <Card className="overflow-hidden">
          {yoklar.map((g) => (
            <ListRow
              key={g.id}
              href={`/students/${g.id}`}
              title={`${g.ad} ${g.soyad}`}
              subtitle={g.sinif_adi}
              trailing={
                g.bildirim > 0 ? (
                  <Badge tone="success">Bildirildi</Badge>
                ) : (
                  <Link href={`/notify/absence?sinif=${g.sinif_id}&tarih=${tarih}`}>
                    <Badge tone="warning">Bildirim bekliyor</Badge>
                  </Link>
                )
              }
            />
          ))}
        </Card>
      )}

      </section>

      <section aria-label="Bugünkü dersler">
      <Section
        title={yonetici ? 'Bugün girilen dersler' : 'Bugünkü ders kayıtlarım'}
        trailing={
          <Link href="/lessons/new" className="btn-text">
            + Ders kaydı
          </Link>
        }
      />
      {dersler.length === 0 ? (
        <p className="text-sm text-muted">Bugün girilmiş ders kaydı yok.</p>
      ) : (
        <Card className="overflow-hidden">
          {dersler.map((d) => (
            <ListRow key={d.id} href={`/lessons/${d.id}`} title={`${d.ders_adi} · ${d.sinif_adi}`} subtitle={`${d.ders_saati}. ders · ${d.konu}`} />
          ))}
        </Card>
      )}
      </section>
      </div>
    </>
  );
}

function StatCard({ value, label, colorClass }: { value: number; label: string; colorClass: string }) {
  return (
    <Card className="p-3 sm:p-4 lg:p-5">
      <div className={`text-3xl font-bold tabular-nums ${colorClass}`}>{value}</div>
      <div className="text-xs/4 text-muted sm:text-sm">{label}</div>
    </Card>
  );
}

function AttendanceBadge({ summary: o }: { summary: SinifOzeti }) {
  if (!o.alindi) return <Badge tone="warning">Alınmadı</Badge>;
  return <Badge tone="success">{o.gelmeyen ? `Alındı · ${o.gelmeyen} devamsız` : 'Alındı'}</Badge>;
}
