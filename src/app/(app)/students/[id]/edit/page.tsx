import { notFound } from 'next/navigation';
import { StudentForm } from '@/components/StudentForm';
import { PageHeader } from '@/components/ui';
import { requireAdmin } from '@/lib/session';
import { student, listClassrooms, listSchools } from '@/lib/queries';

export const metadata = { title: 'Öğrenciyi düzenle' };

export default async function EditStudentPage({ params }: PageProps<'/students/[id]/edit'>) {
  await requireAdmin();
  const o = student(Number((await params).id));
  if (!o) notFound();
  return (
    <div>
      <PageHeader title="Öğrenciyi düzenle" subtitle={`${o.firstName} ${o.lastName}`} backHref={`/students/${o.id}`} />
      <StudentForm student={o} classrooms={listClassrooms()} schools={listSchools()} />
    </div>
  );
}
