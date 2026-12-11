'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { setFlash } from '../flash';
import { queryOne, execute } from '../db';
import { hashPassword, requireAdmin } from '../session';
import { getActivePeriod, isClassroomActive } from '../queries';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import type { UserRole } from '../types';
import { subjectSchema, classroomSchema } from '../schemas';
import { userSchema, institutionNameSchema, whatsappSettingsSchema } from '../schemas';
import { checkWhatsAppConnection, getWhatsAppConfig, type ConnectionCheck } from '../whatsapp';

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
  await setFlash('Sınıf kaydedildi.');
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
  await setFlash('Sınıf silindi.');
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
  await setFlash('Örnek dersler eklendi.');
  revalidatePath('/', 'layout');
}

export async function deleteSubject(id: number) {
  await requireAdmin();
  if (queryOne('SELECT id FROM lesson_logs WHERE subject_id = ?', id)) return;
  execute('DELETE FROM subjects WHERE id = ?', id);
  await setFlash('Ders silindi.');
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
  await setFlash(id ? 'Kullanıcı bilgileri kaydedildi.' : 'Kullanıcı hesabı açıldı.');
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

// ---------- WhatsApp ayarları (/admin/whatsapp) ----------

/**
 * WhatsApp ayarlarını kaydeder. Erişim anahtarı boş gelirse kayıtlı anahtar korunur.
 * Anahtar hiçbir yanıtta istemciye geri gönderilmez (hideFields).
 */
export async function saveWhatsAppSettings(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const user = await requireAdmin();
  const result = parseWithZod(f, { schema: whatsappSettingsSchema });
  if (result.status !== 'success') return result.reply({ hideFields: ['accessToken'] });
  const v = result.value;
  const stored = queryOne<{ accessToken: string }>('SELECT access_token FROM whatsapp_settings WHERE id = 1');
  const accessToken = v.accessToken || stored?.accessToken;
  if (!accessToken) return result.reply({ fieldErrors: { accessToken: ['Erişim anahtarını girin.'] }, hideFields: ['accessToken'] });

  execute(
    `INSERT INTO whatsapp_settings (id, access_token, phone_number_id, business_account_id, api_version, template_language,
       absence_template, announcement_template, homework_template, updated_by, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now','localtime'))
     ON CONFLICT (id) DO UPDATE SET access_token = excluded.access_token, phone_number_id = excluded.phone_number_id,
       business_account_id = excluded.business_account_id, api_version = excluded.api_version, template_language = excluded.template_language,
       absence_template = excluded.absence_template, announcement_template = excluded.announcement_template,
       homework_template = excluded.homework_template, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
    accessToken, v.phoneNumberId, v.businessAccountId || null, v.apiVersion, v.templateLanguage,
    v.absenceTemplate, v.announcementTemplate, v.homeworkTemplate, user.id,
  );
  revalidatePath('/', 'layout');
  return result.reply({ hideFields: ['accessToken'] });
}

/** WhatsApp bağlantısını kaldırır; bildirimler yeniden SMS bağlantısıyla gönderilir. */
export async function removeWhatsAppSettings() {
  await requireAdmin();
  execute('DELETE FROM whatsapp_settings WHERE id = 1');
  await setFlash('WhatsApp bağlantısı kaldırıldı. Bildirimler SMS ile gidecek.');
  revalidatePath('/', 'layout');
}

/** Kayıtlı bilgilerle Meta'ya yalnızca okuma isteği atar; hiçbir veliye mesaj göndermez. */
// Parametre useActionState'in önceki durumu; kullanılmıyor.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function testWhatsAppConnection(_previousState: ConnectionCheck | null): Promise<ConnectionCheck> {
  await requireAdmin();
  const config = getWhatsAppConfig();
  if (!config) return { success: false, message: 'Önce erişim anahtarını ve telefon numarası kimliğini kaydedin.', details: [] };
  return checkWhatsAppConnection(config);
}
