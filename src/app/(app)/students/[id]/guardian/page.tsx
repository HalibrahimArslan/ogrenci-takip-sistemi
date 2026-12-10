import { notFound } from 'next/navigation';
import { GuardianForm } from '@/components/GuardianForm';
import { Notice, PageHeader } from '@/components/ui';
import { yoneticiGerekli } from '@/lib/oturum';
import { ogrenci, ogrenciVelileri } from '@/lib/sorgular';

export const metadata = { title: 'Veli' };

export default async function GuardianPage({ params, searchParams }: PageProps<'/ogrenciler/[id]/veli'>) {
  await yoneticiGerekli();
  const o = ogrenci(Number((await params).id));
  if (!o) notFound();
  const sp = await searchParams;
  const veli = sp.veli ? ogrenciVelileri(o.id).find((v) => v.id === Number(sp.veli)) : undefined;
  return (
    <div className="max-w-2xl">
      <PageHeader title={veli ? 'Veliyi düzenle' : 'Veli ekle'} subtitle={`${o.ad} ${o.soyad}`} backHref={`/ogrenciler/${o.id}`} />
      {sp.yeni ? (
        <div className="mb-3">
          <Notice tone="success">Öğrenci kaydedildi. Şimdi velisini ekleyebilirsiniz.</Notice>
        </div>
      ) : null}
      <GuardianForm key={veli?.id ?? 'yeni'} studentId={o.id} guardian={veli} />
    </div>
  );
}
