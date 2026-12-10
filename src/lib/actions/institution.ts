'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { queryOne, execute } from '../db';
import { hashPassword, requireAdmin } from '../session';
import { getActivePeriod, isClassroomActive } from '../queries';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import type { UserRole } from '../types';
import { subjectSchema, classroomSchema } from '../schemas';
import { userSchema, institutionNameSchema } from '../schemas';

export async function saveClassroom(id: number | null, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await requireAdmin();
  const result = parseWithZod(f, { schema: classroomSchema });
  if (result.status !== 'success') return result.reply();
  const name = result.value.name.toLocaleUpperCase('tr');
  const teacher = result.value.teacherId ?? null;
  if (id && !isClassroomActive(id)) return result.reply({ formErrors: ['Arşivdeki dönemin sınıfları değiştirilemez.'] });
  const period = getActivePeriod();
  if (queryOne('SELECT id FROM classes WHERE period_id = ? AND name = ? AND id != ?', period.id, name, id ?? 0)) {
    return result.reply({ fieldErrors: { name: ['Bu dönemde bu adla bir sınıf var.'] } });
  }
  if (id) execute('UPDATE classes SET name = ?, homeroom_teacher_id = ? WHERE id = ?', name, teacher, id);
  else execute('INSERT INTO classes (period_id, name, homeroom_teacher_id) VALUES (?, ?, ?)', period.id, name, teacher);
  revalidatePath('/', 'layout');
  redirect('/admin/classes');
}

export async function deleteClassroom(id: number) {
  await requireAdmin();
  if (!isClassroomActive(id)) redirect('/admin/classes');
  const enrollmentCount = queryOne<{ n: number }>('SELECT COUNT(*) AS n FROM enrollments WHERE class_id = ?', id)?.n ?? 0;
  const lessonCount = queryOne<{ n: number }>('SELECT COUNT(*) AS n FROM lesson_logs WHERE class_id = ?', id)?.n ?? 0;
  if (enrollmentCount || lessonCount) redirect(`/admin/classes?edit=${id}&error=${enrollmentCount ? 'student' : 'lesson'}`);
  execute('DELETE FROM classes WHERE id = ?', id);
  revalidatePath('/', 'layout');
  redirect('/admin/classes');
}

const SAMPLE_SUBJECTS = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Edebiyat', 'Geometri'];

export async function addSubject(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await requireAdmin();
  const result = parseWithZod(f, { schema: subjectSchema });
  if (result.status !== 'success') return result.reply();
  const { name } = result.value;
  if (queryOne('SELECT id FROM subjects WHERE lower(name) = lower(?)', name)) return result.reply({ fieldErrors: { name: ['Bu ders zaten var.'] } });
  execute('INSERT INTO subjects (name) VALUES (?)', name);
  revalidatePath('/', 'layout');
  return result.reply({ resetForm: true });
}

export async function addSampleSubjects() {
  await requireAdmin();
  for (const d of SAMPLE_SUBJECTS) execute('INSERT OR IGNORE INTO subjects (name) VALUES (?)', d);
  revalidatePath('/', 'layout');
}

export async function deleteSubject(id: number) {
  await requireAdmin();
  if (queryOne('SELECT id FROM lesson_logs WHERE subject_id = ?', id)) return;
  execute('DELETE FROM subjects WHERE id = ?', id);
  revalidatePath('/', 'layout');
}

export async function saveUser(id: number | null, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const isOwnAccount = await requireAdmin();
  const isEditingSelf = id === isOwnAccount.id;
  const result = parseWithZod(f, { schema: userSchema(id, isEditingSelf) });
  if (result.status !== 'success') return result.reply();
  const v = {
    ...result.value,
    role: isEditingSelf ? 'admin' as const : result.value.role as UserRole,
    isActive: isEditingSelf ? true : !!result.value.isActive,
  };
  if (queryOne('SELECT id FROM users WHERE username = ? AND id != ?', v.username, id ?? 0)) {
    return result.reply({ fieldErrors: { username: ['Bu kullanıcı adı alınmış.'] } });
  }

  if (id) {
    execute('UPDATE users SET first_name = ?, last_name = ?, username = ?, phone = ?, role = ?, is_active = ? WHERE id = ?', v.firstName, v.lastName, v.username, v.phone || null, v.role, v.isActive ? 1 : 0, id);
    if (v.password) execute('UPDATE users SET password_hash = ? WHERE id = ?', hashPassword(v.password), id);
    // Pasife alınan veya şifresi değişen kullanıcının açık oturumları kapatılır.
    if (!v.isActive || v.password) execute('DELETE FROM sessions WHERE user_id = ?', id);
  } else {
    execute(
      'INSERT INTO users (first_name, last_name, username, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
      v.firstName, v.lastName, v.username, v.phone || null, hashPassword(v.password), v.role, v.isActive ? 1 : 0,
    );
  }
  revalidatePath('/', 'layout');
  redirect('/admin/teachers');
}

export async function saveInstitutionName(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await requireAdmin();
  const result = parseWithZod(f, { schema: institutionNameSchema });
  if (result.status !== 'success') return result.reply();
  const { institutionName } = result.value;
  execute('UPDATE institution_settings SET institution_name = ? WHERE id = 1', institutionName);
  revalidatePath('/', 'layout');
  return result.reply();
}
