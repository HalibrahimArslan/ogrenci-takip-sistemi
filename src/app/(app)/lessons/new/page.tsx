import { LessonForm } from '@/components/LessonForm';
import { EmptyState, PageHeader } from '@/components/ui';
import { requireUser } from '@/lib/session';
import { listSubjects, listClassrooms } from '@/lib/queries';
import { getToday } from '@/lib/date';

export const metadata = { title: 'Yeni ders kaydı' };

export default async function NewLessonPage() {
  const k = await requireUser();
  const d = listSubjects();
  return (
    <div>
      <PageHeader title="Yeni ders kaydı" backHref="/lessons" />
      {d.length === 0 ? (
        <EmptyState
          message={k.role === 'admin' ? 'Önce ders listesini oluşturun (Matematik, Türkçe…).' : 'Ders listesi boş. Kurum yöneticinize başvurun.'}
          action={k.role === 'admin' ? { label: 'Dersleri düzenle', href: '/admin/subjects' } : undefined}
          icon="book"
        />
      ) : (
        <LessonForm classrooms={listClassrooms()} subjects={d} today={getToday()} />
      )}
    </div>
  );
}
