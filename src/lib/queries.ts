import 'server-only';
import { queryOne, queryAll } from './db';
import type { LessonLog, AttendanceStatus, User, Student, Classroom, Guardian } from './types';

const placeholders = (n: number) => Array.from({ length: n }, () => '?').join(',') || 'NULL';

// ---------- Dönemler ----------

export interface Period {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'archived';
}

/** Aktif dönem. Şema geçişi her zaman bir aktif dönem oluşturur. */
export function getActivePeriod(): Period {
  const d = queryOne<Period>("SELECT id, name, start_date, end_date, status FROM periods WHERE status = 'active'");
  if (!d) throw new Error('Aktif dönem bulunamadı.');
  return d;
}

export function listPeriods(): (Period & { classroomCount: number; studentCount: number })[] {
  return queryAll(`
    SELECT d.id, d.name, d.start_date, d.end_date, d.status,
      (SELECT COUNT(*) FROM classes s WHERE s.period_id = d.id) AS classroom_count,
      (SELECT COUNT(DISTINCT sk.student_id) FROM enrollments sk JOIN classes s ON s.id = sk.class_id WHERE s.period_id = d.id) AS student_count
    FROM periods d ORDER BY d.start_date DESC, d.id DESC`);
}

/** Sınıf aktif dönemde mi? Arşivdeki sınıflara yazma yapılmaz. */
export function isClassroomActive(classroomId: number): boolean {
  return !!queryOne("SELECT s.id FROM classes s JOIN periods d ON d.id = s.period_id WHERE s.id = ? AND d.status = 'active'", classroomId);
}

// ---------- Sınıflar ----------

/** Bir dönemin sınıfları (varsayılan: aktif dönem). */
export function listClassrooms(periodId: number = getActivePeriod().id): Classroom[] {
  return queryAll<Classroom>(
    `SELECT s.id, s.name, s.homeroom_teacher_id, k.first_name || ' ' || k.last_name AS teacher_name,
      (SELECT COUNT(*) FROM students o WHERE o.class_id = s.id AND o.is_active = 1) AS student_count
    FROM classes s LEFT JOIN users k ON k.id = s.homeroom_teacher_id
    WHERE s.period_id = ?
    ORDER BY s.name`,
    periodId,
  );
}

/** Aktif dönemde: yönetici tüm sınıfları, öğretmen yalnızca sınıf öğretmeni olduğu sınıfları görür. */
export function listAuthorizedClassrooms(k: User): Classroom[] {
  const s = listClassrooms();
  return k.role === 'admin' ? s : s.filter((x) => x.homeroomTeacherId === k.id);
}

export function canAccessClassroom(k: User, classroomId: number): boolean {
  return listAuthorizedClassrooms(k).some((s) => s.id === classroomId);
}

export function listClassroomStudents(classroomId: number): Student[] {
  return queryAll<Student>(
    `SELECT * FROM students WHERE class_id = ? AND is_active = 1 ORDER BY CAST(student_number AS INTEGER), first_name, last_name`,
    classroomId,
  );
}

export function student(id: number): Student | undefined {
  return queryOne<Student>(`SELECT o.*, s.name AS classroom_name, sc.name AS school_name FROM students o JOIN classes s ON s.id = o.class_id LEFT JOIN schools sc ON sc.id = o.school_id WHERE o.id = ?`, id);
}

export function listStudentGuardians(studentId: number): Guardian[] {
  return queryAll<Guardian>(
    `SELECT v.*, ov.relationship FROM guardians v JOIN student_guardians ov ON ov.guardian_id = v.id WHERE ov.student_id = ? ORDER BY ov.relationship`,
    studentId,
  );
}

export function getAttendance(classroomId: number, date: string) {
  return queryAll<{ studentId: number; status: AttendanceStatus; recordedAt: string }>(
    `SELECT y.student_id, y.status, y.recorded_at FROM attendance_records y JOIN students o ON o.id = y.student_id
     WHERE o.class_id = ? AND y.date = ?`,
    classroomId,
    date,
  );
}

export interface ClassroomSummary {
  classroom: Classroom;
  isRecorded: boolean;
  absenceCount: number;
  pendingNotificationCount: number;
}

export function getDailySummary(date: string, classrooms: Classroom[]): ClassroomSummary[] {
  const summaryRows = queryAll<{ classroomId: number; attendanceCount: number; absenceCount: number; pendingNotificationCount: number }>(
    `SELECT o.class_id AS classroom_id, COUNT(y.id) AS attendance_count,
       SUM(CASE WHEN y.status = 'absent' THEN 1 ELSE 0 END) AS absence_count,
       SUM(CASE WHEN y.status = 'absent' AND NOT EXISTS (
         SELECT 1 FROM notifications b WHERE b.student_id = o.id AND b.type = 'absence' AND b.related_date = y.date AND b.result != 'failed'
       ) THEN 1 ELSE 0 END) AS pending_notification_count
     FROM students o LEFT JOIN attendance_records y ON y.student_id = o.id AND y.date = ?
     WHERE o.is_active = 1 GROUP BY o.class_id`,
    date,
  );
  const byClassroom = new Map(summaryRows.map((row) => [row.classroomId, row]));
  return classrooms.map((classroom) => {
    const row = byClassroom.get(classroom.id);
    return { classroom, isRecorded: (row?.attendanceCount ?? 0) > 0, absenceCount: row?.absenceCount ?? 0, pendingNotificationCount: row?.pendingNotificationCount ?? 0 };
  });
}

/** Classes this user can see that have students but no attendance recorded for `date` yet. */
export function countPendingAttendance(k: User, date: string): number {
  return getDailySummary(date, listAuthorizedClassrooms(k)).filter((o) => !o.isRecorded && o.classroom.studentCount > 0).length;
}

export function listAbsentStudents(date: string, classroomIds?: number[]) {
  const filter = classroomIds ? `AND o.class_id IN (${placeholders(classroomIds.length)})` : `AND s.period_id = ${getActivePeriod().id}`;
  return queryAll<{ id: number; firstName: string; lastName: string; classroomName: string; classroomId: number; notificationCount: number }>(
    `SELECT o.id, o.first_name, o.last_name, s.name AS classroom_name, s.id AS classroom_id,
       (SELECT COUNT(*) FROM notifications b WHERE b.student_id = o.id AND b.type = 'absence'
          AND b.related_date = y.date AND b.result != 'failed') AS notification_count
     FROM attendance_records y JOIN students o ON o.id = y.student_id JOIN classes s ON s.id = o.class_id
     WHERE y.date = ? AND y.status = 'absent' ${filter} ORDER BY s.name, o.first_name`,
    date,
    ...(classroomIds ?? []),
  );
}

export function getAbsenceCounts(studentId: number): Record<AttendanceStatus, number> {
  const r: Record<AttendanceStatus, number> = { present: 0, absent: 0, late: 0, excused: 0 };
  queryAll<{ status: AttendanceStatus; count: number }>('SELECT status, COUNT(*) AS count FROM attendance_records WHERE student_id = ? GROUP BY status', studentId).forEach(
    (row) => (r[row.status] = row.count),
  );
  return r;
}

/** Schools for the student form's combobox, with how many active students attend each. */
export function listSchools() {
  return queryAll<{ id: number; name: string; studentCount: number }>(
    `SELECT sc.id, sc.name, (SELECT COUNT(*) FROM students o WHERE o.school_id = sc.id AND o.is_active = 1) AS student_count
     FROM schools sc ORDER BY sc.name COLLATE NOCASE`,
  );
}

export type SchoolSummary = { id: number; name: string; studentCount: number };

// Counts every student, active or not, so a school with only passive students is never shown as unused.
const SCHOOL_SUMMARY_SQL = `SELECT sc.id, sc.name, (SELECT COUNT(*) FROM students o WHERE o.school_id = sc.id) AS student_count FROM schools sc`;

/** Schools for the admin screen, with all their students (active and passive). */
export function listSchoolsWithAllStudents(): SchoolSummary[] {
  return queryAll<SchoolSummary>(`${SCHOOL_SUMMARY_SQL} ORDER BY sc.name COLLATE NOCASE`);
}

export function school(id: number): SchoolSummary | undefined {
  return queryOne<SchoolSummary>(`${SCHOOL_SUMMARY_SQL} WHERE sc.id = ?`, id);
}

export type InstitutionOverview = {
  activeStudentCount: number;
  classroomCount: number;
  teacherCount: number;
  schoolCount: number;
  subjectCount: number;
};

/** Counts for the admin home: active students and classes of the active period, active teachers, schools, subjects. */
export function getInstitutionOverview(periodId: number = getActivePeriod().id): InstitutionOverview {
  return queryOne<InstitutionOverview>(
    `SELECT
      (SELECT COUNT(*) FROM students o JOIN classes s ON s.id = o.class_id WHERE s.period_id = ? AND o.is_active = 1) AS active_student_count,
      (SELECT COUNT(*) FROM classes WHERE period_id = ?) AS classroom_count,
      (SELECT COUNT(*) FROM users WHERE role = 'teacher' AND is_active = 1) AS teacher_count,
      (SELECT COUNT(*) FROM schools) AS school_count,
      (SELECT COUNT(*) FROM subjects) AS subject_count`,
    periodId,
    periodId,
  )!;
}

export function listSubjects() {
  return queryAll<{ id: number; name: string }>('SELECT * FROM subjects ORDER BY name');
}

export function listLessonLogs(teacherId?: number): LessonLog[] {
  return queryAll<LessonLog>(
    `SELECT dk.*, dk.class_id AS classroom_id, s.name AS classroom_name, d.name AS subject_name, k.first_name || ' ' || k.last_name AS teacher_name
     FROM lesson_logs dk JOIN classes s ON s.id = dk.class_id JOIN subjects d ON d.id = dk.subject_id
     JOIN users k ON k.id = dk.teacher_id
     WHERE s.period_id = ? ${teacherId ? 'AND dk.teacher_id = ?' : ''}
     ORDER BY dk.date DESC, dk.lesson_number DESC LIMIT 200`,
    getActivePeriod().id,
    ...(teacherId ? [teacherId] : []),
  );
}

export interface Recipient {
  guardianId: number;
  name: string;
  phone: string;
}

/** Seçilen sınıflardaki (veya tüm kurumdaki) aktif öğrencilerin bildirim alan velileri, telefona göre tekil. */
export function listClassroomGuardians(classroomIds: number[] | 'all'): Recipient[] {
  const filter =
    classroomIds === 'all'
      ? `AND o.class_id IN (SELECT id FROM classes WHERE period_id = ${getActivePeriod().id})`
      : `AND o.class_id IN (${placeholders(classroomIds.length)})`;
  return queryAll<Recipient>(
    `SELECT MIN(v.id) AS guardian_id, MIN(v.first_name || ' ' || v.last_name) AS name, v.phone
     FROM guardians v JOIN student_guardians ov ON ov.guardian_id = v.id JOIN students o ON o.id = ov.student_id
     WHERE o.is_active = 1 AND v.receives_sms = 1 ${filter}
     GROUP BY v.phone ORDER BY name`,
    ...(classroomIds === 'all' ? [] : classroomIds),
  );
}

export function listUsers(): User[] {
  return queryAll<User>('SELECT id, first_name, last_name, username, phone, role, is_active FROM users ORDER BY is_active DESC, first_name, last_name');
}

// ---------- Öğrenci durum paneli ----------

export function period(id: number): Period | undefined {
  return queryOne<Period>('SELECT id, name, start_date, end_date, status FROM periods WHERE id = ?', id);
}

export interface StudentStatusFilter {
  periodId: number;
  classroomId?: number;
  status: 'active' | 'inactive' | 'all';
}

export interface StudentStatusRow {
  id: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  isActive: number;
  classroomId: number;
  classroomName: string;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  /** Dönem içindeki son 'Y' (gelmedi) tarihi. */
  lastAbsence: string | null;
  /** Son devamsızlık günü için başarılı bir veli bildirimi var mı (1/0); devamsızlık yoksa null. */
  wasNotified: number | null;
  guardianCount: number;
}

/**
 * Bir dönemdeki öğrencilerin yoklama sayıları (tek sorgu, N+1 yok).
 * - Döneme kayıtlı öğrenciler: sinif_kayitlari → siniflar.donem_id. Öğrenci başına tek satır; dönem içinde
 *   sınıf değiştirdiyse gösterilen (ve sınıf filtresinde kullanılan) sınıf son kayıttır (açık kayıt, yoksa en son başlayan).
 * - Sayılan yoklamalar: dönemin tarih aralığında ve öğrencinin bu dönemdeki kaydı bitmeden (bitiş yoksa açık uçlu).
 *   Alt sınır kayıt başlangıcı değil dönem başlangıcıdır: geçiş adımı mevcut kayıtların başlangıcını geçiş günü
 *   olarak yazdığı için eski yoklamalar aksi hâlde sayılmazdı. Yoklama sınıfa değil öğrenciye bağlı olduğundan
 *   sınıf değişikliği gününde aynı yoklama iki kez sayılmaz.
 */
export function listStudentStatuses(f: StudentStatusFilter): StudentStatusRow[] {
  return queryAll<StudentStatusRow>(
    `WITH d AS (SELECT id, start_date, end_date FROM periods WHERE id = ?),
     enrollment_rows AS (
       SELECT sk.student_id, sk.class_id, s.name AS classroom_name,
         MAX(COALESCE(sk.end_date, '9999-12-31')) OVER (PARTITION BY sk.student_id) AS enrollment_end,
         ROW_NUMBER() OVER (PARTITION BY sk.student_id ORDER BY sk.end_date IS NOT NULL, sk.start_date DESC, sk.class_id DESC) AS row_number
       FROM enrollments sk JOIN classes s ON s.id = sk.class_id JOIN d ON d.id = s.period_id
     ),
     student_period_enrollments AS (
       SELECT k.student_id, k.class_id, k.classroom_name, d.start_date AS first_date, MIN(d.end_date, k.enrollment_end) AS last_date
       FROM enrollment_rows k CROSS JOIN d WHERE k.row_number = 1
     ),
     attendance_counts AS (
       SELECT y.student_id,
         SUM(y.status = 'present') AS present_count, SUM(y.status = 'absent') AS absent_count, SUM(y.status = 'late') AS late_count, SUM(y.status = 'excused') AS excused_count,
         MAX(CASE WHEN y.status = 'absent' THEN y.date END) AS last_absence
       FROM attendance_records y JOIN student_period_enrollments ON student_period_enrollments.student_id = y.student_id AND y.date BETWEEN student_period_enrollments.first_date AND student_period_enrollments.last_date
       GROUP BY y.student_id
     )
     SELECT o.id, o.student_number, o.first_name, o.last_name, o.is_active, student_period_enrollments.class_id, student_period_enrollments.classroom_name,
       COALESCE(attendance_counts.present_count, 0) AS present_count, COALESCE(attendance_counts.absent_count, 0) AS absent_count, COALESCE(attendance_counts.late_count, 0) AS late_count, COALESCE(attendance_counts.excused_count, 0) AS excused_count,
       attendance_counts.last_absence,
       CASE WHEN attendance_counts.last_absence IS NULL THEN NULL ELSE EXISTS (
         SELECT 1 FROM notifications b WHERE b.student_id = o.id AND b.type = 'absence'
           AND b.related_date = attendance_counts.last_absence AND b.result != 'failed'
       ) END AS was_notified,
       (SELECT COUNT(*) FROM student_guardians ov WHERE ov.student_id = o.id) AS guardian_count
     FROM student_period_enrollments JOIN students o ON o.id = student_period_enrollments.student_id LEFT JOIN attendance_counts ON attendance_counts.student_id = o.id
     WHERE (? = 0 OR student_period_enrollments.class_id = ?) AND (? = 'all' OR o.is_active = (? = 'active'))
     ORDER BY o.first_name, o.last_name`,
    f.periodId,
    f.classroomId ?? 0,
    f.classroomId ?? 0,
    f.status,
    f.status,
  );
}
