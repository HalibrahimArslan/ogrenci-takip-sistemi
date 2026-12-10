import { StudentForm } from '@/components/StudentForm';
import { EmptyState, PageHeader } from '@/components/ui';
import { requireAdmin } from '@/lib/session';
import { listClassrooms } from '@/lib/queries';

export const metadata = { title: 'Yeni öğrenci' };

export default async function NewStudentPage() {
  await requireAdmin();
  const s = listClassrooms();
  return (
    <div>
      <PageHeader title="Yeni öğrenci" backHref="/students" />
      {s.length ? <StudentForm classrooms={s} /> : <EmptyState message="Önce bir sınıf ekleyin." action={{ label: 'Sınıf ekle', href: '/admin/classes' }} />}
    </div>
  );
}
