import 'server-only';
import { queryOne, queryAll } from './db';
import { getInstitutionName } from './session';
import { listClassroomGuardians } from './queries';
import { formatShortDate } from './date';
import type { User } from './types';

// WhatsApp şablon parametreleri satır sonu ve sekme içeremez.
export const toSingleLine = (s: string) => s.replace(/\s+/g, ' ').trim();

export function buildAbsenceMessage(fullName: string, date: string, institution: string) {
  return `Sayın veli, öğrenciniz ${fullName} ${formatShortDate(date)} tarihinde kurumumuza gelmemiştir. ${institution}`;
}

/** Toplu bildirimin metni ve alıcıları (duyuru veya ödev). */
export function getBulkNotificationSource(source: { announcementId?: number; lessonLogId?: number }, k: User) {
  const institution = getInstitutionName() ?? '';
  if (source.announcementId) {
    const d = queryOne<{ id: number; title: string; body: string; isInstitutionWide: number; authorId: number }>('SELECT * FROM announcements WHERE id = ?', source.announcementId);
    if (!d || (k.role !== 'admin' && d.authorId !== k.id)) return null;
    const classroomIds = d.isInstitutionWide
      ? ('all' as const)
      : queryAll<{ classroomId: number }>('SELECT class_id FROM announcement_classes WHERE announcement_id = ?', d.id).map((r) => r.classroomId);
    return {
      type: 'announcement' as const, title: d.title, message: d.body, announcementId: d.id,
      parameters: [toSingleLine(institution), toSingleLine(d.body)], recipients: listClassroomGuardians(classroomIds),
    };
  }
  if (source.lessonLogId) {
    const d = queryOne<{ classroomId: number; date: string; homework: string | null; subject: string; teacherId: number }>(
      'SELECT dk.class_id, dk.date, dk.homework, dk.teacher_id, d.name AS subject FROM lesson_logs dk JOIN subjects d ON d.id = dk.subject_id WHERE dk.id = ?',
      source.lessonLogId,
    );
    if (!d?.homework || (k.role !== 'admin' && d.teacherId !== k.id)) return null;
    return {
      type: 'homework' as const, title: `${d.subject} ödevi`, announcementId: null,
      message: `Sayın veli, ${formatShortDate(d.date)} ${d.subject} ödevi: ${d.homework} ${institution}`.trim(),
      parameters: [formatShortDate(d.date), toSingleLine(d.subject), toSingleLine(d.homework), toSingleLine(institution)],
      recipients: listClassroomGuardians([d.classroomId]),
    };
  }
  return null;
}

