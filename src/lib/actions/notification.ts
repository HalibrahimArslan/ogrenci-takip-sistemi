'use server';

import { revalidatePath } from 'next/cache';
import { execute, queryAll } from '../db';
import { requireUser, getInstitutionName } from '../session';
import { listStudentGuardians, canAccessClassroom } from '../queries';
import { buildAbsenceMessage, toSingleLine, getBulkNotificationSource } from '../notificationData';
import { formatShortDate } from '../date';
import { sendTemplate, isWhatsAppEnabled } from '../whatsapp';
import type { User } from '../types';

type NotificationType = 'absence' | 'announcement' | 'homework';

export interface DeliveryReport {
  sentCount?: number;
  failures?: { firstName: string; error: string }[];
  message?: string;
}

function saveNotification(k: User, b: {
  guardianId: number | null; studentId?: number | null; announcementId?: number | null; phone: string; message: string;
  type: NotificationType; channel: 'whatsapp' | 'sms'; relatedDate?: string | null; result: string; error?: string | null;
}) {
  execute(
    `INSERT INTO notifications (sender_id, guardian_id, student_id, announcement_id, phone, message, type, channel, related_date, result, error)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    k.id, b.guardianId, b.studentId ?? null, b.announcementId ?? null, b.phone, b.message, b.type, b.channel, b.relatedDate ?? null, b.result, b.error ?? null,
  );
}

/** Devamsız öğrencilerin seçili velilerine WhatsApp şablon mesajı gönderir. */
export async function sendAbsenceWhatsApp(classroomId: number, date: string, _: DeliveryReport, f: FormData): Promise<DeliveryReport> {
  const k = await requireUser();
  if (!canAccessClassroom(k, classroomId)) return { message: 'Bu sınıf için yetkiniz yok.' };
  if (!isWhatsAppEnabled()) return { message: 'WhatsApp ayarlı değil.' };
  const institution = getInstitutionName() ?? '';
  const students = queryAll<{ id: number; firstName: string; lastName: string }>(
    `SELECT o.id, o.first_name, o.last_name FROM attendance_records y JOIN students o ON o.id = y.student_id
     WHERE o.class_id = ? AND y.date = ? AND y.status = 'absent'`,
    classroomId, date,
  );
  const selected = new Set(f.getAll('guardianIds').map(String));
  let sentCount = 0;
  const failures: { firstName: string; error: string }[] = [];
  for (const o of students) {
    const fullName = `${o.firstName} ${o.lastName}`;
    for (const v of listStudentGuardians(o.id)) {
      if (!selected.has(`${o.id}-${v.id}`)) continue;
      const result = await sendTemplate(v.phone, 'absence', [toSingleLine(fullName), formatShortDate(date), toSingleLine(institution)]);
      saveNotification(k, {
        guardianId: v.id, studentId: o.id, phone: v.phone, message: buildAbsenceMessage(fullName, date, institution), type: 'absence',
        channel: 'whatsapp', relatedDate: date, result: result.success ? 'sent' : 'failed', error: result.success ? null : result.error,
      });
      if (result.success) sentCount++;
      else failures.push({ firstName: `${v.firstName} ${v.lastName} (${fullName})`, error: result.error });
    }
  }
  revalidatePath('/', 'layout');
  return { sentCount, failures };
}

/** Duyuru veya ödevi tüm alıcılara WhatsApp ile gönderir. */
// İkinci parametre useActionState'in önceki durumu; kullanılmıyor.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function sendBulkWhatsApp(source: { announcementId?: number; lessonLogId?: number }, _previousState: DeliveryReport): Promise<DeliveryReport> {
  const k = await requireUser();
  if (!isWhatsAppEnabled()) return { message: 'WhatsApp ayarlı değil.' };
  const v = getBulkNotificationSource(source, k);
  if (!v) return { message: 'Kayıt bulunamadı veya yetkiniz yok.' };
  let sentCount = 0;
  const failures: { firstName: string; error: string }[] = [];
  for (const a of v.recipients) {
    const result = await sendTemplate(a.phone, v.type, v.parameters);
    saveNotification(k, {
      guardianId: a.guardianId, announcementId: v.announcementId, phone: a.phone, message: v.message, type: v.type, channel: 'whatsapp',
      result: result.success ? 'sent' : 'failed', error: result.success ? null : result.error,
    });
    if (result.success) sentCount++;
    else failures.push({ firstName: a.name, error: result.error });
  }
  revalidatePath('/', 'layout');
  return { sentCount, failures };
}

/** SMS bağlantısı açıldığında kayıt tutar (teslimat doğrulanamaz). */
export async function recordSmsOpened(b: {
  type: NotificationType; message: string; recipients: { guardianId: number; phone: string }[]; studentId?: number; announcementId?: number; relatedDate?: string;
}) {
  const k = await requireUser();
  for (const a of b.recipients.slice(0, 50)) {
    saveNotification(k, {
      guardianId: a.guardianId, studentId: b.studentId, announcementId: b.announcementId, phone: a.phone, message: b.message.slice(0, 2000),
      type: b.type, channel: 'sms', relatedDate: b.relatedDate, result: 'opened',
    });
  }
  revalidatePath('/', 'layout');
}
