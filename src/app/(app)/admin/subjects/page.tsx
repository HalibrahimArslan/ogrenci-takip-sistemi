import { ConfirmButton } from '@/components/ConfirmButton';
import { SubjectForm } from '@/components/SubjectForm';
import { Section, EmptyState, Card, PageHeader, ListRow } from '@/components/ui';
import { queryAll } from '@/lib/db';
import { deleteSubject, addSampleSubjects } from '@/lib/actions/institution';
import { requireAdmin } from '@/lib/session';

export const metadata = { title: 'Dersler' };

export default async function SubjectsPage() {
  await requireAdmin();
  const rows = queryAll<{ id: number; name: string; lessonCount: number }>(
    'SELECT d.id, d.name, (SELECT COUNT(*) FROM lesson_logs k WHERE k.subject_id = d.id) AS lesson_count FROM subjects d ORDER BY d.name',
  );
  return (
    <div>
      <PageHeader title="Dersler" subtitle="Ders kaydında seçilen ders listesi" backHref="/admin" />
      <Card className="p-4">
        <SubjectForm />
      </Card>
      <Section title={`Dersler (${rows.length})`} />
      {rows.length === 0 ? (
        <Card>
          <EmptyState message="Henüz ders yok." icon="book" />
          <form action={addSampleSubjects} className="pb-6 text-center">
            <button className="btn-secondary">Örnek dersleri ekle</button>
          </form>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {rows.map((d) => (
            <ListRow
              key={d.id}
              title={d.name}
              subtitle={d.lessonCount ? `${d.lessonCount} ders kaydı` : undefined}
              trailing={
                d.lessonCount ? undefined : (
                  <ConfirmButton action={deleteSubject.bind(null, d.id)} question={`${d.name} silinsin mi?`} className="btn-text text-absent">
                    Sil
                  </ConfirmButton>
                )
              }
            />
          ))}
        </Card>
      )}
    </div>
  );
}
