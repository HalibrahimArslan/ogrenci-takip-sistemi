'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { setFlash } from '../flash';
import { execute, queryAll, withTransaction } from '../db';
import { requireAdmin } from '../session';
import { getActivePeriod } from '../queries';
import { getToday } from '../date';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { periodRolloverSchema, periodSchema } from '../schemas';

/** Aktif dönemin adını ve tarihlerini günceller. */
export async function updatePeriod(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await requireAdmin();
  const result = parseWithZod(f, { schema: periodSchema });
  if (result.status !== 'success') return result.reply();
  const { name, startDate, endDate } = result.value;
  execute("UPDATE periods SET name = ?, start_date = ?, end_date = ? WHERE status = 'active'", name, startDate, endDate);
  revalidatePath('/', 'layout');
  return result.reply();
}

/**
 * Yeni döneme geçiş (geri alınamaz):
 * 1. Eski dönem arşive alınır, yeni dönem aktif olur.
 * 2. Seçilen sınıflar yeni adlarıyla kopyalanır (sınıf öğretmeni korunur).
 * 3. Öğrenciler sınıflarının kopyasına aktarılır; "ayrılıyor" işaretliler ve sınıfı kopyalanmayanlar pasife alınır.
 */
export async function rollOverToNewPeriod(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await requireAdmin();
  const activePeriod = getActivePeriod();
  const result = parseWithZod(f, { schema: periodRolloverSchema });
  if (result.status !== 'success') return result.reply();
  const { name, startDate, endDate } = result.value;
  const h: Record<string, string[]> = {};
  if (startDate <= activePeriod.startDate) h.startDate = ['Yeni dönem, aktif dönemden sonra başlamalı.'];

  const previousClassrooms = queryAll<{ id: number; name: string; homeroomTeacherId: number | null }>(
    'SELECT id, name, homeroom_teacher_id FROM classes WHERE period_id = ?',
    activePeriod.id,
  );
  const classroomsToCopy = new Set(result.value.copyClassroomIds.map(Number));
  const newNames = new Map<number, string>();
  for (const s of previousClassrooms) {
    if (!classroomsToCopy.has(s.id)) continue;
    const classroomName = String(f.get(`name-${s.id}`) ?? '').trim().toLocaleUpperCase('tr');
    if (!classroomName || classroomName.length > 20) h[`name-${s.id}`] = ['Sınıf adını girin (en fazla 20 karakter).'];
    else if ([...newNames.values()].includes(classroomName)) h[`name-${s.id}`] = ['Bu ad başka bir sınıfa verildi.'];
    newNames.set(s.id, classroomName);
  }
  if (f.get('confirmed') !== 'on') h.confirmed = ['Geçişi onaylayın.'];
  if (Object.keys(h).length) return result.reply({ fieldErrors: h });

  const leavingStudents = new Set(result.value.leavingStudentIds.map(Number));
  const students = queryAll<{ id: number; classroomId: number }>(
    'SELECT o.id, o.class_id FROM students o JOIN classes s ON s.id = o.class_id WHERE s.period_id = ? AND o.is_active = 1',
    activePeriod.id,
  );
  const day = getToday();

  withTransaction(() => {
    execute("UPDATE periods SET status = 'archived' WHERE id = ?", activePeriod.id);
    const newPeriodId = execute("INSERT INTO periods (name, start_date, end_date, status) VALUES (?, ?, ?, 'active')", name, startDate, endDate).id;
    const classroomMap = new Map<number, number>();
    for (const s of previousClassrooms) {
      if (!classroomsToCopy.has(s.id)) continue;
      const newClassroomId = execute(
        'INSERT INTO classes (period_id, name, homeroom_teacher_id, copied_from_id) VALUES (?, ?, ?, ?)',
        newPeriodId, newNames.get(s.id)!, s.homeroomTeacherId, s.id,
      ).id;
      classroomMap.set(s.id, newClassroomId);
    }
    for (const o of students) {
      const newClassroomId = classroomMap.get(o.classroomId);
      if (!leavingStudents.has(o.id) && newClassroomId) {
        execute("UPDATE enrollments SET end_date = ?, leave_reason = 'transferred' WHERE student_id = ? AND class_id = ?", day, o.id, o.classroomId);
        execute('INSERT OR REPLACE INTO enrollments (student_id, class_id, start_date) VALUES (?, ?, ?)', o.id, newClassroomId, startDate);
        execute('UPDATE students SET class_id = ? WHERE id = ?', newClassroomId, o.id);
      } else {
        execute("UPDATE enrollments SET end_date = ?, leave_reason = 'left' WHERE student_id = ? AND class_id = ?", day, o.id, o.classroomId);
        execute('UPDATE students SET is_active = 0 WHERE id = ?', o.id);
      }
    }
  });
  revalidatePath('/', 'layout');
  await setFlash('Yeni döneme geçildi. Önceki dönem arşive alındı.');
  redirect('/admin/periods');
}

