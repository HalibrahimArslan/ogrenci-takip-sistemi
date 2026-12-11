import { notFound } from 'next/navigation';
import { Notice, EmptyState, PageHeader } from '@/components/ui';
import { queryOne, queryAll } from '@/lib/db';
import { requireUser, getInstitutionName } from '@/lib/session';
import { listStudentGuardians, canAccessClassroom } from '@/lib/queries';
import { getToday, isValidDate, formatShortDate } from '@/lib/date';
import { isWhatsAppEnabled } from '@/lib/whatsapp';
import { AbsenceNotifier } from './AbsenceNotifier';

export const metadata = { title: 'Velilere bildirim' };

export default async function AbsenceNotificationPage({ searchParams }: PageProps<'/notify/absence'>) {
  const k = await requireUser();
  const sp = await searchParams;
  const classroomId = Number(sp.class);
  const date = typeof sp.date === 'string' && isValidDate(sp.date) ? sp.date : getToday();
  const classroom = queryOne<{ name: string }>('SELECT name FROM classes WHERE id = ?', classroomId);
  if (!classroom) notFound();
  if (!canAccessClassroom(k, classroomId)) return <Notice tone="warning">Bu sınıf için yetkiniz yok.</Notice>;

  const students = queryAll<{ id: number; firstName: string; lastName: string; lastResult: string | null; channel: string | null }>(
    `SELECT o.id, o.first_name, o.last_name,
       (SELECT result FROM notifications b WHERE b.student_id = o.id AND b.type = 'absence' AND b.related_date = y.date ORDER BY (b.result != 'failed') DESC, b.id DESC LIMIT 1) AS last_result,
       (SELECT channel FROM notifications b WHERE b.student_id = o.id AND b.type = 'absence' AND b.related_date = y.date ORDER BY (b.result != 'failed') DESC, b.id DESC LIMIT 1) AS channel
     FROM attendance_records y JOIN students o ON o.id = y.student_id
     WHERE o.class_id = ? AND y.date = ? AND y.status = 'absent'
     ORDER BY CAST(o.student_number AS INTEGER), o.first_name`,
    classroomId, date,
  );

  return (
    <div>
      <PageHeader title="Velilere bildirim" subtitle={`${classroom.name} · ${formatShortDate(date)} · ${students.length} öğrenci gelmedi`} backHref="/" />
      {sp.new ? (
        <div className="mb-3">
          <Notice tone="success">Yoklama kaydedildi.</Notice>
        </div>
      ) : null}
      {students.length === 0 ? (
        <EmptyState message="Bu tarihte gelmeyen öğrenci yok." />
      ) : (
        <AbsenceNotifier
          classroomId={classroomId}
          date={date}
          institutionName={getInstitutionName() ?? ''}
          whatsappEnabled={isWhatsAppEnabled()}
          isAdmin={k.role === 'admin'}
          students={students.map((o) => ({
            id: o.id,
            firstName: `${o.firstName} ${o.lastName}`,
            lastResult: o.lastResult,
            channel: o.channel,
            guardians: listStudentGuardians(o.id).map((v) => ({ id: v.id, firstName: `${v.firstName} ${v.lastName}`, relationship: v.relationship ?? '', phone: v.phone, receivesSms: !!v.receivesSms })),
          }))}
        />
      )}
    </div>
  );
}
