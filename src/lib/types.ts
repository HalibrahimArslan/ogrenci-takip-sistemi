export type UserRole = 'admin' | 'teacher';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export const ATTENDANCE_STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  username: string;
  phone: string | null;
  role: UserRole;
  isActive: number;
}

export interface Classroom {
  id: number;
  name: string;
  homeroomTeacherId: number | null;
  teacherName: string | null;
  studentCount: number;
}

export interface Student {
  id: number;
  classroomId: number;
  classroomName?: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  nationalId: string;
  schoolId: number | null;
  /** Joined from schools; present on queries that select it. */
  schoolName?: string | null;
  address: string;
  parentStatus: string;
  isActive: number;
}

export interface Guardian {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  receivesSms: number;
  relationship?: string;
}

export interface Subject {
  id: number;
  name: string;
}

export interface LessonLog {
  id: number;
  classroomId: number;
  subjectId: number;
  teacherId: number;
  date: string;
  lessonNumber: number;
  topic: string;
  notes: string | null;
  homework: string | null;
  classroomName?: string;
  subjectName?: string;
  teacherName?: string;
}

export const PARENT_STATUSES = ['together', 'separated', 'mother_deceased', 'father_deceased', 'both_deceased'] as const;
export const RELATIONSHIPS = ['mother', 'father', 'legal_guardian', 'other'] as const;
