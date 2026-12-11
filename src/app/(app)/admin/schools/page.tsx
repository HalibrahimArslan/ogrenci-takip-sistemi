import { Section, EmptyState, Card, PageHeader, ListRow } from '@/components/ui';
import { requireAdmin } from '@/lib/session';
import { listSchoolsWithAllStudents } from '@/lib/queries';

export const metadata = { title: 'Okullar' };

export default async function SchoolsPage() {
  await requireAdmin();
  const rows = listSchoolsWithAllStudents();
  return (
    <div>
      <PageHeader title="Okullar" subtitle="Öğrenci formunda seçilen okullar" backHref="/admin" />
      <Section title={`Okullar (${rows.length})`} />
      {rows.length === 0 ? (
        <Card>
          <EmptyState message="Henüz okul yok. Okullar öğrenci eklerken oluşur." icon="building" />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {rows.map((s) => (
            <ListRow key={s.id} href={`/admin/schools/${s.id}`} title={s.name} subtitle={s.studentCount ? `${s.studentCount} öğrenci` : 'Öğrencisi yok'} />
          ))}
        </Card>
      )}
    </div>
  );
}
