import Link from 'next/link';
import { EmptyState, Icon, Card, PageHeader, ListRow } from '@/components/ui';
import { requireUser } from '@/lib/session';
import { listLessonLogs, listClassrooms } from '@/lib/queries';
import { formatShortDate, formatLongDate } from '@/lib/date';
import type { LessonLog } from '@/lib/types';
import { Pagination } from '@/components/Pagination';
import { paginate, parsePage } from '@/lib/pagination';

export const metadata = { title: 'Dersler' };

export default async function LessonsPage({ searchParams }: PageProps<'/lessons'>) {
  const k = await requireUser();
  const admin = k.role === 'admin';
  const sp = await searchParams;
  const classroom = Number(sp.class) || 0;
  const rows = listLessonLogs(admin ? undefined : k.id).filter((d) => !classroom || d.classroomId === classroom);
  const { items, pageInfo } = paginate(rows, parsePage(sp.page));
  const dateGroups = new Map<string, LessonLog[]>();
  items.forEach((d) => dateGroups.set(d.date, [...(dateGroups.get(d.date) ?? []), d]));
  const allClassrooms = admin ? listClassrooms() : [];

  return (
    <>
      <PageHeader
        title="Dersler"
        subtitle="İşlenen konu ve ödev kayıtları"
        trailing={
          <Link href="/lessons/new" className="btn-primary">
            <Icon name="plus" /> <span className="hidden sm:inline">Ders kaydı</span>
          </Link>
        }
      />
      {allClassrooms.length > 1 ? (
        <form className="mb-4 flex gap-2">
          <select name="class" defaultValue={classroom || ''} className="field w-auto min-w-36" aria-label="Sınıf">
            <option value="">Tüm sınıflar</option>
            {allClassrooms.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button className="btn-secondary">Uygula</button>
        </form>
      ) : null}
      {rows.length === 0 ? (
        <Card>
          <EmptyState message="Henüz ders kaydı yok. Derste işlenen konuyu ve ödevi buradan girebilirsiniz." icon="book" action={{ label: 'Ders kaydı ekle', href: '/lessons/new' }} />
        </Card>
      ) : (
        <>
        {/* Tablet and desktop: one table, newest first. */}
        <Card className="hidden overflow-hidden md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-divider bg-surface-muted text-xs font-semibold text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Tarih</th>
                <th scope="col" className="px-4 py-3">Saat</th>
                <th scope="col" className="px-4 py-3">Ders</th>
                <th scope="col" className="px-4 py-3">Sınıf</th>
                <th scope="col" className="px-4 py-3">Konu</th>
                <th scope="col" className="hidden px-4 py-3 lg:table-cell">Ödev</th>
                {admin ? <th scope="col" className="hidden px-4 py-3 xl:table-cell">Öğretmen</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {items.map((d) => (
                <tr key={d.id} className="relative hover:bg-surface-muted">
                  <td className="px-4 py-3 whitespace-nowrap text-muted tabular-nums">{formatShortDate(d.date)}</td>
                  <td className="px-4 py-3 text-muted tabular-nums">{d.lessonNumber}.</td>
                  <td className="px-4 py-3 font-medium">
                    <Link href={`/lessons/${d.id}`} className="after:absolute after:inset-0">
                      {d.subjectName}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{d.classroomName}</td>
                  <td className="max-w-64 px-4 py-3">
                    <span className="line-clamp-2">{d.topic}</span>
                  </td>
                  <td className="hidden max-w-64 px-4 py-3 text-muted lg:table-cell">
                    <span className="line-clamp-2">{d.homework ?? '—'}</span>
                  </td>
                  {admin ? <td className="hidden px-4 py-3 whitespace-nowrap text-muted xl:table-cell">{d.teacherName}</td> : null}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <div className="space-y-3 md:hidden">
          {[...dateGroups.entries()].map(([date, records]) => (
            <Card key={date} className="overflow-hidden">
              <h2 className="px-4 pt-3 text-sm font-medium text-muted">{formatLongDate(date)}</h2>
              {records.map((d) => (
                <ListRow
                  key={d.id}
                  href={`/lessons/${d.id}`}
                  title={`${d.lessonNumber}. ders · ${d.subjectName} · ${d.classroomName}`}
                  subtitle={[d.topic, d.homework ? `Ödev: ${d.homework}` : null, admin ? d.teacherName : null].filter(Boolean).join(' · ')}
                />
              ))}
            </Card>
          ))}
        </div>
        <Pagination pageInfo={pageInfo} path="/lessons" searchParams={sp} noun="ders kaydı" />
        </>
      )}
    </>
  );
}
