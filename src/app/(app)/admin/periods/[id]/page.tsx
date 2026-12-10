import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, Card, EmptyState, Notice, PageHeader, Section } from '@/components/ui';
import { queryOne, queryAll } from '@/lib/db';
import { requireAdmin } from '@/lib/session';
import type { Period } from '@/lib/queries';
import { formatShortDate } from '@/lib/date';

export const metadata = { title: 'Dönem' };

/** Read-only summary of a period: classes, enrolled students, attendance rate and lesson count. */
export default async function PeriodDetailPage({ params }: PageProps<'/admin/periods/[id]'>) {
  await requireAdmin();
  const period = queryOne<Period>('SELECT id, name, start_date, end_date, status FROM periods WHERE id = ?', Number((await params).id));
  if (!period) notFound();
  const classrooms = queryAll<{ id: number; name: string; teacherName: string | null; studentCount: number; leftCount: number; presentCount: number; attendanceCount: number; lessonCount: number }>(
    `SELECT s.id, s.name, k.first_name || ' ' || k.last_name AS teacher_name,
       (SELECT COUNT(*) FROM enrollments sk WHERE sk.class_id = s.id) AS student_count,
       (SELECT COUNT(*) FROM enrollments sk WHERE sk.class_id = s.id AND sk.leave_reason = 'left') AS left_count,
       (SELECT COUNT(*) FROM attendance_records y JOIN enrollments sk ON sk.student_id = y.student_id AND sk.class_id = s.id
          WHERE y.date BETWEEN ? AND ? AND y.status IN ('present','late')) AS present_count,
       (SELECT COUNT(*) FROM attendance_records y JOIN enrollments sk ON sk.student_id = y.student_id AND sk.class_id = s.id
          WHERE y.date BETWEEN ? AND ?) AS attendance_count,
       (SELECT COUNT(*) FROM lesson_logs dk WHERE dk.class_id = s.id) AS lesson_count
     FROM classes s LEFT JOIN users k ON k.id = s.homeroom_teacher_id
     WHERE s.period_id = ? ORDER BY s.name`,
    period.startDate, period.endDate, period.startDate, period.endDate, period.id,
  );
  return (
    <div>
      <PageHeader
        title={period.name}
        subtitle={
          <span className="flex items-center gap-2">
            {formatShortDate(period.startDate)} – {formatShortDate(period.endDate)}
            {period.status === 'active' ? <Badge tone="success">Aktif</Badge> : <Badge>Arşiv</Badge>}
          </span>
        }
        backHref="/admin/periods"
        trailing={
          <Link href={`/admin/student-status?period=${period.id}&status=all`} className="btn-secondary">
            Öğrenci durumu
          </Link>
        }
      />
      {period.status === 'archived' ? <Notice>Bu dönem arşivde: kayıtlar görüntülenir ama değiştirilemez.</Notice> : null}
      <Section title={`Sınıflar (${classrooms.length})`} />
      {classrooms.length === 0 ? (
        <Card>
          <EmptyState message="Bu dönemde sınıf yok." />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-divider bg-surface-muted text-xs font-semibold text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Sınıf</th>
                <th scope="col" className="px-4 py-3">Sınıf öğretmeni</th>
                <th scope="col" className="px-4 py-3 text-right">Öğrenci</th>
                <th scope="col" className="px-4 py-3 text-right">Ayrılan</th>
                <th scope="col" className="px-4 py-3 text-right">Devam</th>
                <th scope="col" className="px-4 py-3 text-right">Ders kaydı</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider tabular-nums">
              {classrooms.map((s) => (
                <tr key={s.id}>
                  <th scope="row" className="px-4 py-3 font-medium">{s.name}</th>
                  <td className="px-4 py-3 text-muted">{s.teacherName ?? '—'}</td>
                  <td className="px-4 py-3 text-right">{s.studentCount}</td>
                  <td className="px-4 py-3 text-right">{s.leftCount}</td>
                  <td className="px-4 py-3 text-right">{s.attendanceCount ? `%${Math.round((s.presentCount / s.attendanceCount) * 100)}` : '—'}</td>
                  <td className="px-4 py-3 text-right">{s.lessonCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
