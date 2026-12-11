'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { setFlash } from '../flash';
import { queryOne, execute, withTransaction } from '../db';
import { requireAdmin } from '../session';
import { isClassroomActive } from '../queries';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { studentSchema, guardianSchema } from '../schemas';
import { capitalizeWords, searchKey } from '../text';

export async function saveStudent(id: number | null, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await requireAdmin();
  const result = parseWithZod(f, { schema: studentSchema });
  if (result.status !== 'success') return result.reply();
  const v = result.value;
  const fieldErrors: Record<string, string[]> = {};
  if (queryOne('SELECT id FROM students WHERE national_id = ? AND id != ?', v.nationalId, id ?? 0)) fieldErrors.nationalId = ['Bu TC ile kayıtlı bir öğrenci var.'];
  if (!isClassroomActive(v.classroomId)) fieldErrors.classroomId = ['Sınıf seçin.'];
  if (v.schoolId && !queryOne('SELECT id FROM schools WHERE id = ?', v.schoolId)) fieldErrors.schoolId = ['Okulu listeden seçin.'];
  if (Object.keys(fieldErrors).length) return result.reply({ fieldErrors });

  // A typed school that already exists (same search key) is reused instead of duplicated.
  const schoolId =
    v.schoolId ??
    withTransaction(() => {
      const name = capitalizeWords(v.newSchool ?? '');
      const key = searchKey(name);
      return queryOne<{ id: number }>('SELECT id FROM schools WHERE search_key = ?', key)?.id ?? execute('INSERT INTO schools (name, search_key) VALUES (?, ?)', name, key).id;
    });

  const values = [v.classroomId, v.studentNumber, v.firstName, v.lastName, v.nationalId, schoolId, v.address, v.parentStatus] as const;
  if (id) {
    const currentStudent = queryOne<{ classroomId: number }>('SELECT class_id FROM students WHERE id = ?', id);
    withTransaction(() => {
      execute(
        'UPDATE students SET class_id = ?, student_number = ?, first_name = ?, last_name = ?, national_id = ?, school_id = ?, address = ?, parent_status = ? WHERE id = ?',
        ...values, id,
      );
      // Sınıf değiştiyse sınıf kaydı geçmişi güncellenir.
      if (currentStudent && currentStudent.classroomId !== v.classroomId) {
        execute("UPDATE enrollments SET end_date = date('now','localtime'), leave_reason = 'class_changed' WHERE student_id = ? AND class_id = ?", id, currentStudent.classroomId);
        execute('INSERT OR REPLACE INTO enrollments (student_id, class_id) VALUES (?, ?)', id, v.classroomId);
      }
    });
    revalidatePath('/', 'layout');
    await setFlash('Öğrenci bilgileri kaydedildi.');
    redirect(`/students/${id}`);
  }
  const r = withTransaction(() => {
    const newStudent = execute(
      'INSERT INTO students (class_id, student_number, first_name, last_name, national_id, school_id, address, parent_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      ...values,
    );
    execute('INSERT INTO enrollments (student_id, class_id) VALUES (?, ?)', newStudent.id, v.classroomId);
    return newStudent;
  });
  revalidatePath('/', 'layout');
  // Yeni öğrenciden sonra veli eklemeye geçilir.
  await setFlash('Öğrenci kaydedildi. Şimdi velisini ekleyebilirsiniz.');
  redirect(`/students/${r.id}/guardian`);
}

export async function setStudentActive(id: number) {
  await requireAdmin();
  execute('UPDATE students SET is_active = 1 - is_active WHERE id = ?', id);
  const nowActive = queryOne<{ isActive: number }>('SELECT is_active FROM students WHERE id = ?', id)?.isActive === 1;
  await setFlash(nowActive ? 'Öğrenci yeniden aktif edildi.' : 'Öğrenci pasife alındı.');
  revalidatePath('/', 'layout');
}

export async function saveGuardian(studentId: number, guardianId: number | null, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await requireAdmin();
  const result = parseWithZod(f, { schema: guardianSchema });
  if (result.status !== 'success') return result.reply();
  const v = result.value;

  const existingGuardian = queryOne<{ id: number; firstName: string; lastName: string }>('SELECT id, first_name, last_name FROM guardians WHERE phone = ?', v.phone);
  if (existingGuardian && existingGuardian.id !== guardianId) {
    // Aynı numara başka veliye kayıtlı: onay alınırsa o veli öğrenciye bağlanır (kardeşler).
    if (v.linkGuardian !== '1') {
      return result.reply({ formErrors: [`Bu numara ${existingGuardian.firstName} ${existingGuardian.lastName} adına kayıtlı. Kaydet'e tekrar basarsanız bu veli öğrenciye bağlanır.`] });
    }
    withTransaction(() => {
      if (guardianId) execute('DELETE FROM student_guardians WHERE student_id = ? AND guardian_id = ?', studentId, guardianId);
      execute('INSERT OR REPLACE INTO student_guardians (student_id, guardian_id, relationship) VALUES (?, ?, ?)', studentId, existingGuardian.id, v.relationship);
    });
  } else {
    const receivesSms = v.sms ?? false;
    withTransaction(() => {
      if (guardianId) {
        execute('UPDATE guardians SET first_name = ?, last_name = ?, phone = ?, receives_sms = ? WHERE id = ?', v.firstName, v.lastName, v.phone, receivesSms ? 1 : 0, guardianId);
        execute('UPDATE student_guardians SET relationship = ? WHERE student_id = ? AND guardian_id = ?', v.relationship, studentId, guardianId);
      } else {
        const r = execute('INSERT INTO guardians (first_name, last_name, phone, receives_sms) VALUES (?, ?, ?, ?)', v.firstName, v.lastName, v.phone, receivesSms ? 1 : 0);
        execute('INSERT INTO student_guardians (student_id, guardian_id, relationship) VALUES (?, ?, ?)', studentId, r.id, v.relationship);
      }
    });
  }
  revalidatePath('/', 'layout');
  await setFlash('Veli kaydedildi.');
  redirect(`/students/${studentId}`);
}

export async function removeGuardian(studentId: number, guardianId: number) {
  await requireAdmin();
  withTransaction(() => {
    execute('DELETE FROM student_guardians WHERE student_id = ? AND guardian_id = ?', studentId, guardianId);
    // Başka öğrenciye bağlı değilse veli kaydı da silinir.
    execute('DELETE FROM guardians WHERE id = ? AND NOT EXISTS (SELECT 1 FROM student_guardians WHERE guardian_id = ?)', guardianId, guardianId);
  });
  revalidatePath('/', 'layout');
  await setFlash('Veli kaldırıldı.');
  redirect(`/students/${studentId}`);
}
