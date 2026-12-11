import { notFound } from 'next/navigation';
import { ConfirmButton } from '@/components/ConfirmButton';
import { SchoolMergeForm } from '@/components/SchoolMergeForm';
import { SchoolRenameForm } from '@/components/SchoolRenameForm';
import { Card, PageHeader, Section } from '@/components/ui';
import { deleteSchool } from '@/lib/actions/school';
import { listSchoolsWithAllStudents, school } from '@/lib/queries';
import { requireAdmin } from '@/lib/session';

export const metadata = { title: 'Okul' };

export default async function SchoolPage({ params }: PageProps<'/admin/schools/[id]'>) {
  await requireAdmin();
  const id = Number((await params).id);
  const current = school(id);
  if (!current) notFound();
  const others = listSchoolsWithAllStudents().filter((s) => s.id !== id);
  const countText = current.studentCount ? `${current.studentCount} öğrenci` : 'Öğrencisi yok';

  return (
    <div>
      <PageHeader title={current.name} subtitle={countText} backHref="/admin/schools" />
      <Card className="p-4">
        {/* key: after a rename the field shows the saved spelling */}
        <SchoolRenameForm key={current.name} schoolId={id} name={current.name} />
      </Card>

      {others.length > 0 ? (
        <>
          <Section title="Başka bir okulla birleştir" />
          <Card className="p-4">
            <p className="mb-3 text-muted">
              Aynı okul iki kez eklendiyse kullanın. {current.studentCount ? `Bu okulun ${current.studentCount} öğrencisi` : 'Bu okul'} seçtiğiniz okula
              taşınır ve bu kayıt silinir. Geri alınamaz.
            </p>
            <SchoolMergeForm
              schoolId={id}
              schoolName={current.name}
              options={others.map((s) => ({ value: String(s.id), label: s.name, hint: s.studentCount ? `${s.studentCount} öğrenci` : undefined }))}
            />
          </Card>
        </>
      ) : null}

      {current.studentCount === 0 ? (
        <>
          <Section title="Okulu sil" />
          <Card className="flex items-center justify-between gap-3 p-4">
            <p className="text-muted">Bu okula bağlı öğrenci yok.</p>
            <ConfirmButton action={deleteSchool.bind(null, id)} question={`${current.name} silinsin mi?`}>
              Sil
            </ConfirmButton>
          </Card>
        </>
      ) : null}
    </div>
  );
}
