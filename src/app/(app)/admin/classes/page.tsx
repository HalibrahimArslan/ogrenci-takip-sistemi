import { ConfirmButton } from '@/components/ConfirmButton';
import { ClassroomForm } from '@/components/ClassroomForm';
import { Notice, Section, EmptyState, Card, PageHeader, ListRow } from '@/components/ui';
import { sinifSil } from '@/lib/actions/institution';
import { yoneticiGerekli } from '@/lib/session';
import { kullanicilar, siniflar } from '@/lib/queries';

export const metadata = { title: 'Sınıflar' };

export default async function ClassroomsPage({ searchParams }: PageProps<'/admin/classes'>) {
  await yoneticiGerekli();
  const sp = await searchParams;
  const liste = siniflar();
  const duzenlenen = liste.find((s) => s.id === Number(sp.duzenle));
  const ogretmenler = kullanicilar()
    .filter((k) => k.aktif)
    .map((k) => ({ id: k.id, ad: `${k.ad} ${k.soyad}` }));
  return (
    <>
      <PageHeader title="Sınıflar" backHref="/admin" />
      <div className="lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-x-8">
      <Card className="p-4 lg:sticky lg:top-8 lg:p-5">
        <h2 className="mb-3 text-lg font-semibold">{duzenlenen ? `${duzenlenen.ad} sınıfını düzenle` : 'Yeni sınıf'}</h2>
        {sp.hata ? (
          <div className="mb-3">
            <Notice tone="danger">{sp.hata === 'ogrenci' ? 'Bu sınıfta öğrenci var. Önce öğrencileri başka sınıfa taşıyın.' : 'Bu sınıfa ait ders kayıtları var.'}</Notice>
          </div>
        ) : null}
        <ClassroomForm key={duzenlenen?.id ?? 'yeni'} classroom={duzenlenen} teachers={ogretmenler} />
        {duzenlenen ? (
          <div className="mt-3 flex gap-2">
            <a href="/admin/classes" className="btn-secondary">
              Vazgeç
            </a>
            <ConfirmButton action={sinifSil.bind(null, duzenlenen.id)} question={`${duzenlenen.ad} silinsin mi?`}>
              Sınıfı sil
            </ConfirmButton>
          </div>
        ) : null}
      </Card>
      <div className="lg:-mt-6">
      <Section title={`Sınıflar (${liste.length})`} />
      {liste.length === 0 ? (
        <EmptyState message="Henüz sınıf yok." />
      ) : (
        <Card className="overflow-hidden">
          {liste.map((s) => (
            <ListRow key={s.id} href={`/admin/classes?duzenle=${s.id}`} title={s.ad} subtitle={`${s.ogretmen_adi ?? 'Sınıf öğretmeni yok'} · ${s.ogrenci_sayisi} öğrenci`} />
          ))}
        </Card>
      )}
      </div>
      </div>
    </>
  );
}
