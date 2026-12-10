import { notFound } from 'next/navigation';
import { GuardianForm } from '@/components/GuardianForm';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Notice, PageHeader } from '@/components/ui';
import { removeGuardian } from '@/lib/actions/student';
import { requireAdmin } from '@/lib/session';
import { student, listStudentGuardians } from '@/lib/queries';

export const metadata = { title: 'Veli' };

export default async function GuardianPage({ params, searchParams }: PageProps<'/students/[id]/guardian'>) {
  await requireAdmin();
  const o = student(Number((await params).id));
  if (!o) notFound();
  const sp = await searchParams;
  const guardian = sp.guardian ? listStudentGuardians(o.id).find((v) => v.id === Number(sp.guardian)) : undefined;
  return (
    <div>
      <PageHeader title={guardian ? 'Veliyi düzenle' : 'Veli ekle'} subtitle={`${o.firstName} ${o.lastName}`} backHref={`/students/${o.id}`} />
      {sp.new ? (
        <div className="mb-3">
          <Notice tone="success">Öğrenci kaydedildi. Şimdi velisini ekleyebilirsiniz.</Notice>
        </div>
      ) : null}
      <GuardianForm key={guardian?.id ?? 'yeni'} studentId={o.id} guardian={guardian} />
      {guardian ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-sm text-muted">Veli başka bir öğrenciye (ör. kardeşine) bağlı değilse kaydı tamamen silinir.</p>
          <ConfirmButton action={removeGuardian.bind(null, o.id, guardian.id)} question={`${guardian.firstName} ${guardian.lastName} bu öğrenciden kaldırılsın mı?`}>
            Veliyi öğrenciden kaldır
          </ConfirmButton>
        </div>
      ) : null}
    </div>
  );
}
