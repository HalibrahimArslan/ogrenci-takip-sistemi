import { ConfirmButton } from '@/components/ConfirmButton';
import { ClassroomForm } from '@/components/ClassroomForm';
import { Notice, Section, EmptyState, Card, PageHeader, ListRow } from '@/components/ui';
import { deleteClassroom } from '@/lib/actions/institution';
import { requireAdmin } from '@/lib/session';
import { listUsers, listClassrooms } from '@/lib/queries';

export const metadata = { title: 'Sınıflar' };

export default async function ClassroomsPage({ searchParams }: PageProps<'/admin/classes'>) {
  await requireAdmin();
  const sp = await searchParams;
  const rows = listClassrooms();
  const editedClassroom = rows.find((s) => s.id === Number(sp.edit));
  const teachers = listUsers()
    .filter((k) => k.isActive)
    .map((k) => ({ id: k.id, firstName: `${k.firstName} ${k.lastName}` }));
  return (
    <>
      <PageHeader title="Sınıflar" backHref="/admin" />
      <div className="lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-x-8">
      <Card className="p-4 lg:sticky lg:top-8 lg:p-5">
        <h2 className="mb-3 text-lg font-semibold">{editedClassroom ? `${editedClassroom.name} sınıfını düzenle` : 'Yeni sınıf'}</h2>
        {sp.error ? (
          <div className="mb-3">
            <Notice tone="danger">{sp.error === 'student' ? 'Bu sınıfta öğrenci var. Önce öğrencileri başka sınıfa taşıyın.' : 'Bu sınıfa ait ders kayıtları var.'}</Notice>
          </div>
        ) : null}
        <ClassroomForm key={editedClassroom?.id ?? 'yeni'} classroom={editedClassroom} teachers={teachers} />
        {editedClassroom ? (
          <div className="mt-3 flex gap-2">
            <a href="/admin/classes" className="btn-secondary">
              Vazgeç
            </a>
            <ConfirmButton action={deleteClassroom.bind(null, editedClassroom.id)} question={`${editedClassroom.name} silinsin mi?`}>
              Sınıfı sil
            </ConfirmButton>
          </div>
        ) : null}
      </Card>
      <div className="lg:-mt-6">
      <Section title={`Sınıflar (${rows.length})`} />
      {rows.length === 0 ? (
        <EmptyState message="Henüz sınıf yok." />
      ) : (
        <Card className="overflow-hidden">
          {rows.map((s) => (
            <ListRow key={s.id} href={`/admin/classes?edit=${s.id}`} title={s.name} subtitle={`${s.teacherName ?? 'Sınıf öğretmeni yok'} · ${s.studentCount} öğrenci`} />
          ))}
        </Card>
      )}
      </div>
      </div>
    </>
  );
}
