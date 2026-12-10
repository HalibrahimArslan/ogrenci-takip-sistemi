import { notFound } from 'next/navigation';
import { GuardianForm } from '@/components/GuardianForm';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Notice, PageHeader } from '@/components/ui';
import { veliKaldir } from '@/lib/actions/student';
import { yoneticiGerekli } from '@/lib/session';
import { ogrenci, ogrenciVelileri } from '@/lib/queries';

export const metadata = { title: 'Veli' };

export default async function GuardianPage({ params, searchParams }: PageProps<'/students/[id]/guardian'>) {
  await yoneticiGerekli();
  const o = ogrenci(Number((await params).id));
  if (!o) notFound();
  const sp = await searchParams;
  const veli = sp.veli ? ogrenciVelileri(o.id).find((v) => v.id === Number(sp.veli)) : undefined;
  return (
    <div>
      <PageHeader title={veli ? 'Veliyi düzenle' : 'Veli ekle'} subtitle={`${o.ad} ${o.soyad}`} backHref={`/students/${o.id}`} />
      {sp.yeni ? (
        <div className="mb-3">
          <Notice tone="success">Öğrenci kaydedildi. Şimdi velisini ekleyebilirsiniz.</Notice>
        </div>
      ) : null}
      <GuardianForm key={veli?.id ?? 'yeni'} studentId={o.id} guardian={veli} />
      {veli ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-sm text-muted">Veli başka bir öğrenciye (ör. kardeşine) bağlı değilse kaydı tamamen silinir.</p>
          <ConfirmButton action={veliKaldir.bind(null, o.id, veli.id)} question={`${veli.ad} ${veli.soyad} bu öğrenciden kaldırılsın mı?`}>
            Veliyi öğrenciden kaldır
          </ConfirmButton>
        </div>
      ) : null}
    </div>
  );
}
