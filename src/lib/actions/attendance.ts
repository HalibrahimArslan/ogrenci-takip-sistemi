'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { setFlash } from '../flash';
import { execute, withTransaction } from '../db';
import { requireUser } from '../session';
import { isClassroomActive, canAccessClassroom, listClassroomStudents } from '../queries';
import { getToday, isValidDate, addDays } from '../date';
import { ATTENDANCE_STATUSES, type AttendanceStatus } from '../types';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { attendanceSchema } from '../schemas';

export async function saveAttendance(classroomId: number, date: string, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const k = await requireUser();
  const result = parseWithZod(f, { schema: attendanceSchema });
  if (!canAccessClassroom(k, classroomId)) return result.reply({ formErrors: ['Bu sınıfın yoklamasını yalnızca sınıf öğretmeni veya yönetici alabilir.'] });
  if (!isClassroomActive(classroomId)) return result.reply({ formErrors: ['Arşivdeki dönemin sınıflarına yoklama girilemez.'] });
  const earliestDate = k.role === 'admin' ? addDays(getToday(), -30) : getToday();
  if (!isValidDate(date) || date > getToday() || date < earliestDate) return result.reply({ formErrors: ['Bu tarih için yoklama alınamaz.'] });
  if (result.status !== 'success') return result.reply();

  const students = listClassroomStudents(classroomId);
  let absentCount = 0;
  withTransaction(() => {
    for (const o of students) {
      const rawStatus = String(f.get(`status-${o.id}`) ?? 'present') as AttendanceStatus;
      const status = ATTENDANCE_STATUSES.includes(rawStatus) ? rawStatus : 'present';
      if (status === 'absent') absentCount++;
      execute(
        `INSERT INTO attendance_records (student_id, date, status, recorded_by) VALUES (?, ?, ?, ?)
         ON CONFLICT(student_id, date) DO UPDATE SET status = excluded.status,
           recorded_by = excluded.recorded_by, recorded_at = datetime('now','localtime')`,
        o.id, date, status, k.id,
      );
    }
  });
  revalidatePath('/', 'layout');
  // Gelmeyen varsa doğrudan veli bildirimi ekranına geçilir.
  await setFlash('Yoklama kaydedildi.');
  if (absentCount > 0) redirect(`/notify/absence?class=${classroomId}&date=${date}`);
  redirect('/');
}
