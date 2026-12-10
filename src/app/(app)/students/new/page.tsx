import { StudentForm } from '@/components/StudentForm';
import { EmptyState, PageHeader } from '@/components/ui';
import { yoneticiGerekli } from '@/lib/oturum';
import { siniflar } from '@/lib/sorgular';

export const metadata = { title: 'Yeni öğrenci' };

export default async function NewStudentPage() {
  await yoneticiGerekli();
  const s = siniflar();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Yeni öğrenci" backHref="/ogrenciler" />
      {s.length ? <StudentForm classrooms={s} /> : <EmptyState message="Önce bir sınıf ekleyin." action={{ label: 'Sınıf ekle', href: '/kurum/siniflar' }} />}
    </div>
  );
}
