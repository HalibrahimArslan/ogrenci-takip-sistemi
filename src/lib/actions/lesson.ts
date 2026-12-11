'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { setFlash } from '../flash';
import { queryOne, execute } from '../db';
import { requireUser } from '../session';
import { isClassroomActive } from '../queries';
import { getToday } from '../date';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { lessonLogSchema } from '../schemas';

function canEditLessonLog(userId: number, admin: boolean, id: number) {
  const d = queryOne<{ teacherId: number; classroomId: number }>('SELECT teacher_id, class_id FROM lesson_logs WHERE id = ?', id);
  return !!d && isClassroomActive(d.classroomId) && (admin || d.teacherId === userId);
}

export async function saveLessonLog(id: number | null, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const k = await requireUser();
  const result = parseWithZod(f, { schema: lessonLogSchema });
  if (result.status !== 'success') return result.reply();
  if (id && !canEditLessonLog(k.id, k.role === 'admin', id)) return result.reply({ formErrors: ['Bu kaydı yalnızca dersi giren öğretmen veya yönetici düzenleyebilir.'] });
  const v = result.value;
  const fieldErrors: Record<string, string[]> = {};
  if (v.date > getToday()) fieldErrors.date = ['Geçerli bir tarih seçin (ileri tarih olamaz).'];
  if (!isClassroomActive(v.classroomId)) fieldErrors.classroomId = ['Sınıf seçin.'];
  if (!queryOne('SELECT id FROM subjects WHERE id = ?', v.subjectId)) fieldErrors.subjectId = ['Ders seçin.'];
  if (!fieldErrors.lessonNumber && !fieldErrors.date && queryOne('SELECT id FROM lesson_logs WHERE class_id = ? AND date = ? AND lesson_number = ? AND id != ?', v.classroomId, v.date, v.lessonNumber, id ?? 0)) {
    fieldErrors.lessonNumber = ['Bu sınıfın bu ders saati için kayıt zaten var.'];
  }
  if (Object.keys(fieldErrors).length) return result.reply({ fieldErrors });

  const values = [v.classroomId, v.subjectId, v.date, v.lessonNumber, v.topic, v.notes || null, v.homework || null] as const;
  let lessonLogId = id;
  if (id) {
    execute('UPDATE lesson_logs SET class_id = ?, subject_id = ?, date = ?, lesson_number = ?, topic = ?, notes = ?, homework = ? WHERE id = ?', ...values, id);
  } else {
    lessonLogId = execute('INSERT INTO lesson_logs (class_id, subject_id, date, lesson_number, topic, notes, homework, teacher_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', ...values, k.id).id;
  }
  revalidatePath('/', 'layout');
  // Ödev girildiyse ve kullanıcı istediyse velilere bildirim ekranına geç.
  await setFlash(id ? 'Ders kaydı güncellendi.' : 'Ders kaydı eklendi.');
  if (v.homework && v.notifyHomework) redirect(`/notify/bulk?lesson=${lessonLogId}`);
  redirect('/lessons');
}

export async function deleteLessonLog(id: number) {
  const k = await requireUser();
  if (!canEditLessonLog(k.id, k.role === 'admin', id)) return;
  execute('DELETE FROM lesson_logs WHERE id = ?', id);
  revalidatePath('/', 'layout');
  await setFlash('Ders kaydı silindi.');
  redirect('/lessons');
}
