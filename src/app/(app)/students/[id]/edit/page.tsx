import { notFound } from 'next/navigation';
import { StudentForm } from '@/components/StudentForm';
import { PageHeader } from '@/components/ui';
import { yoneticiGerekli } from '@/lib/session';
import { ogrenci, siniflar } from '@/lib/queries';

export const metadata = { title: 'Öğrenciyi düzenle' };

export default async function EditStudentPage({ params }: PageProps<'/students/[id]/edit'>) {
  await yoneticiGerekli();
  const o = ogrenci(Number((await params).id));
  if (!o) notFound();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Öğrenciyi düzenle" subtitle={`${o.ad} ${o.soyad}`} backHref={`/students/${o.id}`} />
      <StudentForm student={o} classrooms={siniflar()} />
    </div>
  );
}
