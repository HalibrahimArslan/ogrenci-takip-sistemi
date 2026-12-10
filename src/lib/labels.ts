import type { AttendanceStatus, UserRole } from './types';

export const ATTENDANCE_LABELS: Record<AttendanceStatus, { short: string; label: string }> = {
  present: { short: 'G', label: 'Geldi' },
  absent: { short: 'Y', label: 'Gelmedi' },
  late: { short: 'GK', label: 'Geç kaldı' },
  excused: { short: 'İ', label: 'İzinli' },
};

export const RELATIONSHIP_LABELS = {
  mother: 'Anne',
  father: 'Baba',
  legal_guardian: 'Vasi',
  other: 'Diğer',
} as const;

export const PARENT_STATUS_LABELS = {
  together: 'Birlikte',
  separated: 'Ayrı / Boşanmış',
  mother_deceased: 'Anne vefat',
  father_deceased: 'Baba vefat',
  both_deceased: 'İkisi de vefat',
} as const;

export const ROLE_LABELS: Record<UserRole, string> = { admin: 'Yönetici', teacher: 'Öğretmen' };
export const PERIOD_STATUS_LABELS = { active: 'Aktif', archived: 'Arşiv' } as const;
export const NOTIFICATION_TYPE_LABELS = { absence: 'Devamsızlık', announcement: 'Duyuru', homework: 'Ödev' } as const;
export const DELIVERY_RESULT_LABELS = { sent: 'Gönderildi', opened: 'SMS açıldı', failed: 'Gönderilemedi', pending: 'Bekliyor' } as const;
export const LEAVE_REASON_LABELS = { transferred: 'Aktarıldı', left: 'Ayrıldı', class_changed: 'Sınıf değiştirdi' } as const;
