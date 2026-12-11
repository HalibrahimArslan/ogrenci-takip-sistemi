import Link from 'next/link';
import { EmptyState, Icon, Card, Badge, PageHeader, ListRow } from '@/components/ui';
import { queryAll } from '@/lib/db';
import { maskNationalId } from '@/lib/validation';
import { requireUser } from '@/lib/session';
import { listAuthorizedClassrooms } from '@/lib/queries';
import type { Student } from '@/lib/types';
import { Pagination } from '@/components/Pagination';
import { paginate, parsePage } from '@/lib/pagination';

export const metadata = { title: 'Öğrenciler' };

export default async function StudentsPage({ searchParams }: PageProps<'/students'>) {
  const k = await requireUser();
  const admin = k.role === 'admin';
  const sp = await searchParams;
  const q = (typeof sp.q === 'string' ? sp.q : '').trim();
  const classroom = Number(sp.class) || 0;
  const inactive = admin && sp.status === 'inactive';

  const classrooms = listAuthorizedClassrooms(k);
  const matchingIds = classrooms.map((s) => s.id).filter((id) => !classroom || id === classroom);
  const students = matchingIds.length
    ? queryAll<Student & { guardianCount: number }>(
        `SELECT o.*, s.name AS classroom_name, sc.name AS school_name,
           (SELECT COUNT(*) FROM student_guardians ov WHERE ov.student_id = o.id) AS guardian_count
         FROM students o JOIN classes s ON s.id = o.class_id LEFT JOIN schools sc ON sc.id = o.school_id
         WHERE o.class_id IN (${matchingIds.map(() => '?').join(',')}) AND o.is_active = ?
         ORDER BY s.name, CAST(o.student_number AS INTEGER), o.first_name`,
        ...matchingIds,
        inactive ? 0 : 1,
      )
    : [];
  const search = q.toLocaleLowerCase('tr');
  const rows = students.filter(
    (o) => !search || `${o.firstName} ${o.lastName}`.toLocaleLowerCase('tr').includes(search) || o.studentNumber === search || (admin && search.length >= 4 && o.nationalId.endsWith(search)),
  );
  const { items, pageInfo } = paginate(rows, parsePage(sp.page));

  return (
    <>
      <PageHeader
        title="Öğrenciler"
        trailing={
          admin && classrooms.length ? (
            <Link href="/students/new" className="btn-primary">
              <Icon name="plus" /> <span className="hidden sm:inline">Öğrenci ekle</span>
            </Link>
          ) : undefined
        }
      />
      <form className="mb-4 space-y-3 md:flex md:items-center md:gap-2 md:space-y-0" role="search">
        <div className="flex gap-2 md:flex-1">
          <label htmlFor="q" className="sr-only">
            Ara
          </label>
          <input id="q" name="q" defaultValue={q} className="field" placeholder={admin ? 'Ad, soyad, no veya TC son 4 hane' : 'Ad, soyad veya öğrenci no'} />
          <button className="btn-secondary md:hidden">Uygula</button>
        </div>
        {classrooms.length > 1 || admin ? (
          <div className="flex flex-wrap gap-2 md:flex-nowrap">
            {classrooms.length > 1 ? (
              <select name="class" defaultValue={classroom || ''} className="field w-auto min-w-32" aria-label="Sınıf">
                <option value="">Tüm sınıflar</option>
                {classrooms.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            ) : null}
            {admin ? (
              <select name="status" defaultValue={inactive ? 'inactive' : 'active'} className="field w-auto min-w-32" aria-label="Durum">
                <option value="active">Aktif</option>
                <option value="inactive">Pasif</option>
              </select>
            ) : null}
          </div>
        ) : null}
        <button className="btn-secondary hidden md:inline-flex">Uygula</button>
      </form>

      {classrooms.length === 0 ? (
        <Card>
          <EmptyState
            message={admin ? 'Önce bir sınıf ekleyin.' : 'Size atanmış sınıf yok. Kurum yöneticinize başvurun.'}
            action={admin ? { label: 'Sınıf ekle', href: '/admin/classes' } : undefined}
          />
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            message={q ? `'${q}' ile eşleşen öğrenci yok.` : 'Henüz öğrenci eklenmedi.'}
            action={admin && !q ? { label: 'İlk öğrenciyi ekle', href: '/students/new' } : undefined}
            icon="users"
          />
        </Card>
      ) : (
        <>
          <p className="mb-2 text-xs text-muted">{rows.length} öğrenci</p>
          {/* Tablet and desktop: a scannable table; phones keep the compact list below. */}
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-divider bg-surface-muted text-xs font-semibold text-muted">
                <tr>
                  <th scope="col" className="w-20 px-4 py-3">No</th>
                  <th scope="col" className="px-4 py-3">Ad soyad</th>
                  <th scope="col" className="px-4 py-3">Sınıf</th>
                  <th scope="col" className="hidden px-4 py-3 lg:table-cell">Gittiği okul</th>
                  {admin ? <th scope="col" className="px-4 py-3">TC kimlik no</th> : null}
                  <th scope="col" className="px-4 py-3 text-right">Veli</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {items.map((o) => (
                  <tr key={o.id} className="relative hover:bg-surface-muted">
                    <td className="px-4 py-3 text-muted tabular-nums">{o.studentNumber}</td>
                    <td className="px-4 py-3 font-medium">
                      <Link href={`/students/${o.id}`} className="after:absolute after:inset-0">
                        {o.firstName} {o.lastName}
                      </Link>
                      {inactive ? (
                        <span className="ml-2">
                          <Badge tone="danger">Pasif</Badge>
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{o.classroomName}</td>
                    <td className="hidden max-w-56 truncate px-4 py-3 text-muted lg:table-cell">{o.schoolName}</td>
                    {admin ? <td className="px-4 py-3 text-muted tabular-nums">{maskNationalId(o.nationalId)}</td> : null}
                    <td className="px-4 py-3 text-right tabular-nums">
                      {o.guardianCount ? o.guardianCount : <Badge tone="warning">Yok</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card className="overflow-hidden md:hidden">
            {items.map((o) => (
              <ListRow
                key={o.id}
                href={`/students/${o.id}`}
                title={`${o.firstName} ${o.lastName}`}
                subtitle={[o.classroomName, `No ${o.studentNumber}`, admin ? maskNationalId(o.nationalId) : null].filter(Boolean).join(' · ')}
                trailing={inactive ? <Badge tone="danger">Pasif</Badge> : undefined}
              />
            ))}
          </Card>
          <Pagination pageInfo={pageInfo} path="/students" searchParams={sp} noun="öğrenci" />
        </>
      )}
    </>
  );
}
