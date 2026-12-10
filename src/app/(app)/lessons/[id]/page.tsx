import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LessonForm } from '@/components/LessonForm';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Notice, PageHeader } from '@/components/ui';
import { queryOne } from '@/lib/db';
import { deleteLessonLog } from '@/lib/actions/lesson';
import { requireUser } from '@/lib/session';
import { isClassroomActive, listSubjects, listClassrooms } from '@/lib/queries';
import { getToday } from '@/lib/date';
import type { LessonLog } from '@/lib/types';

export const metadata = { title: 'Ders kaydı' };

export default async function LessonDetailPage({ params }: PageProps<'/lessons/[id]'>) {
  const k = await requireUser();
  const record = queryOne<LessonLog>('SELECT *, class_id AS classroom_id FROM lesson_logs WHERE id = ?', Number((await params).id));
  if (!record) notFound();
  const isAuthorized = isClassroomActive(record.classroomId) && (k.role === 'admin' || record.teacherId === k.id);
  const previousLessons = queryOne<{ topic: string }>(
    'SELECT topic FROM lesson_logs WHERE class_id = ? AND subject_id = ? AND (date < ? OR (date = ? AND lesson_number < ?)) ORDER BY date DESC, lesson_number DESC',
    record.classroomId, record.subjectId, record.date, record.date, record.lessonNumber,
  )?.topic;
  return (
    <div>
      <PageHeader
        title="Ders kaydı"
        backHref="/lessons"
        trailing={
          record.homework && isAuthorized ? (
            <Link href={`/notify/bulk?lesson=${record.id}`} className="btn-text">
              Ödevi bildir
            </Link>
          ) : undefined
        }
      />
      {!isAuthorized ? (
        <div className="mb-3">
          <Notice tone="warning">Bu kaydı yalnızca dersi giren öğretmen veya yönetici, aktif dönemde düzenleyebilir.</Notice>
        </div>
      ) : null}
      <LessonForm lesson={record} classrooms={listClassrooms()} subjects={listSubjects()} today={getToday()} previousTopic={previousLessons} readOnly={!isAuthorized} />
      {isAuthorized ? (
        <div className="mt-6">
          <ConfirmButton action={deleteLessonLog.bind(null, record.id)} question="Bu ders kaydı silinsin mi?">
            Kaydı sil
          </ConfirmButton>
        </div>
      ) : null}
    </div>
  );
}
