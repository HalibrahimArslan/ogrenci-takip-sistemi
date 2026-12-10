import { LessonForm } from '@/components/LessonForm';
import { EmptyState, PageHeader } from '@/components/ui';
import { kullaniciGerekli } from '@/lib/oturum';
import { dersler, siniflar } from '@/lib/sorgular';
import { bugun } from '@/lib/tarih';

export const metadata = { title: 'Yeni ders kaydı' };

export default async function NewLessonPage() {
  const k = await kullaniciGerekli();
  const d = dersler();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Yeni ders kaydı" backHref="/dersler" />
      {d.length === 0 ? (
        <EmptyState
          message={k.rol === 'yonetici' ? 'Önce ders listesini oluşturun (Matematik, Türkçe…).' : 'Ders listesi boş. Kurum yöneticinize başvurun.'}
          action={k.rol === 'yonetici' ? { label: 'Dersleri düzenle', href: '/kurum/dersler' } : undefined}
          icon="book"
        />
      ) : (
        <LessonForm classrooms={siniflar()} subjects={d} today={bugun()} />
      )}
    </div>
  );
}
