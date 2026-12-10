import { StudentForm } from '@/components/StudentForm';
import { EmptyState, PageHeader } from '@/components/ui';
import { requireAdmin } from '@/lib/session';
import { listClassrooms, listSchools } from '@/lib/queries';

export const metadata = { title: 'Yeni öğrenci' };

export default async function NewStudentPage() {
  await requireAdmin();
  const s = listClassrooms();
  return (
    <div>
      <PageHeader title="Yeni öğrenci" backHref="/students" />
      {s.length ? <StudentForm classrooms={s} schools={listSchools()} /> : <EmptyState message="Önce bir sınıf ekleyin." action={{ label: 'Sınıf ekle', href: '/admin/classes' }} />}
    </div>
  );
}
