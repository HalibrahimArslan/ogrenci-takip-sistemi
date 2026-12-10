import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MaskedValue } from '@/components/MaskedValue';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Section, Icon, Card, Badge, PageHeader, ListRow } from '@/components/ui';
import { hepsi } from '@/lib/db';
import { maskeAdres, maskeTc, telefonBicim } from '@/lib/dogrulama';
import { ogrenciAktiflik, veliKaldir } from '@/lib/eylemler/ogrenci';
import { kullaniciGerekli } from '@/lib/oturum';
import { devamsizlikSayilari, ogrenci, ogrenciVelileri, sinifaYetkili } from '@/lib/sorgular';
import { uluslararasi } from '@/lib/sms';
import { kisaTarih } from '@/lib/tarih';
import { DURUMLAR, DURUM_BILGI, type Durum } from '@/lib/tipler';

export default async function StudentDetailPage({ params }: PageProps<'/ogrenciler/[id]'>) {
  const k = await kullaniciGerekli();
  const o = ogrenci(Number((await params).id));
  // Yönetici her öğrenciyi (arşivdekiler dahil) görür; öğretmen yalnızca aktif dönemdeki kendi sınıfını.
  if (!o || (k.rol !== 'yonetici' && !sinifaYetkili(k, o.sinif_id))) notFound();
  const yonetici = k.rol === 'yonetici';
  const veliler = ogrenciVelileri(o.id);
  const sayilar = devamsizlikSayilari(o.id);
  const sonlar = hepsi<{ tarih: string; durum: Durum }>(
    "SELECT tarih, durum FROM yoklamalar WHERE ogrenci_id = ? AND durum != 'G' ORDER BY tarih DESC LIMIT 10",
    o.id,
  );
  const renk: Record<Durum, string> = { G: 'text-present', Y: 'text-absent', GK: 'text-late', I: 'text-excused' };

  return (
    <>
      <PageHeader
        title={`${o.ad} ${o.soyad}`}
        subtitle={
          <span className="flex items-center gap-2">
            {o.sinif_adi} · Öğrenci no {o.okul_no} {!o.aktif ? <Badge tone="danger">Pasif</Badge> : null}
          </span>
        }
        backHref="/ogrenciler"
        trailing={
          yonetici ? (
            <Link href={`/ogrenciler/${o.id}/duzenle`} className="btn-text">
              Düzenle
            </Link>
          ) : undefined
        }
      />

      <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-x-8">
      <div>
      <Card className="divide-y divide-divider px-4 py-1">
        {yonetici ? (
          <div className="py-2.5">
            <div className="text-xs text-muted">TC kimlik no</div>
            <MaskedValue masked={maskeTc(o.tc)} revealed={o.tc} />
          </div>
        ) : null}
        <div className="py-3">
          <div className="text-xs text-muted">Gittiği okul</div>
          <div className="font-medium">{o.okul || '—'}</div>
        </div>
        {yonetici ? (
          <>
            <div className="py-3">
              <div className="text-xs text-muted">Anne-baba durumu</div>
              <div className="font-medium">{o.anne_baba_durumu}</div>
            </div>
            <div className="py-2.5">
              <div className="text-xs text-muted">Adres</div>
              <MaskedValue masked={maskeAdres(o.adres)} revealed={o.adres} seconds={30} />
            </div>
          </>
        ) : null}
      </Card>

      <Section
        title="Veliler"
        trailing={
          yonetici ? (
            <Link href={`/ogrenciler/${o.id}/veli`} className="btn-text">
              + Veli ekle
            </Link>
          ) : undefined
        }
      />
      {veliler.length === 0 ? (
        <p className="text-sm text-muted">Kayıtlı veli yok.</p>
      ) : (
        <Card className="overflow-hidden">
          {veliler.map((v) => (
            <ListRow
              key={v.id}
              href={yonetici ? `/ogrenciler/${o.id}/veli?veli=${v.id}` : undefined}
              title={`${v.ad} ${v.soyad} · ${v.yakinlik}`}
              subtitle={`${telefonBicim(v.telefon)} · ${v.sms_alsin ? 'Bildirim alır' : 'Bildirim almaz'}`}
              trailing={
                <>
                  <a href={`tel:${uluslararasi(v.telefon)}`} aria-label={`${v.ad} ara`} className="inline-flex size-11 items-center justify-center rounded-full text-primary hover:bg-primary-soft">
                    <Icon name="phone" />
                  </a>
                  <a href={`sms:${uluslararasi(v.telefon)}`} aria-label={`${v.ad} mesaj`} className="inline-flex size-11 items-center justify-center rounded-full text-primary hover:bg-primary-soft">
                    <Icon name="message" />
                  </a>
                  {yonetici ? (
                    <ConfirmButton
                      action={veliKaldir.bind(null, o.id, v.id)}
                      question={`${v.ad} ${v.soyad} bu öğrenciden kaldırılsın mı?`}
                      ariaLabel={`${v.ad} kaldır`}
                      className="inline-flex size-11 items-center justify-center rounded-full text-absent hover:bg-absent-soft"
                    >
                      ✕
                    </ConfirmButton>
                  ) : null}
                </>
              }
            />
          ))}
        </Card>
      )}

      </div>

      <aside aria-label="Devamsızlık" className="lg:sticky lg:top-8 lg:-mt-6">
      <Section title="Devamsızlık" />
      <div className="grid grid-cols-4 gap-2">
        {DURUMLAR.map((d) => (
          <Card key={d} className="p-3 text-center">
            <div className={`text-2xl font-bold tabular-nums ${renk[d]}`}>{sayilar[d]}</div>
            <div className="text-xs text-muted">{DURUM_BILGI[d].ad}</div>
          </Card>
        ))}
      </div>
      {sayilar.Y >= 10 ? (
        <div className="mt-2">
          <Badge tone="danger">{sayilar.Y} gün devamsız</Badge>
        </div>
      ) : null}
      {sonlar.length ? (
        <Card className="mt-3 overflow-hidden">
          {sonlar.map((s) => (
            <ListRow key={s.tarih} title={kisaTarih(s.tarih)} trailing={<Badge tone={s.durum === 'Y' ? 'danger' : s.durum === 'GK' ? 'warning' : 'info'}>{DURUM_BILGI[s.durum].ad}</Badge>} />
          ))}
        </Card>
      ) : null}

      {yonetici ? (
        <div className="mt-8">
          <ConfirmButton
            action={ogrenciAktiflik.bind(null, o.id)}
            question={o.aktif ? `${o.ad} ${o.soyad} listelerden ve yoklamadan çıkarılacak. Kayıt silinmez. Devam edilsin mi?` : 'Öğrenci yeniden aktif edilsin mi?'}
            className={o.aktif ? 'btn-danger w-full sm:w-auto' : 'btn-secondary w-full sm:w-auto'}
          >
            {o.aktif ? 'Öğrenciyi pasife al' : 'Öğrenciyi yeniden aktif et'}
          </ConfirmButton>
        </div>
      ) : null}
      </aside>
      </div>
    </>
  );
}
