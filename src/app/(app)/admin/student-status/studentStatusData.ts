// Öğrenci durum paneli: filtreleri çözme, devam oranı, süzme ve sıralama. Sayfa ve CSV aynı mantığı kullanır.
import 'server-only';
import { getActivePeriod, period, listStudentStatuses, listClassrooms, type Period, type StudentStatusRow } from '@/lib/queries';

export type AbsenceThreshold = '' | '5' | '10' | 'under_90';
export type SortOrder = 'name' | 'class' | 'rate' | 'absences';
type AttendanceStatus = 'active' | 'inactive' | 'all';

export interface Filters {
  period: Period;
  classroomId: number;
  status: AttendanceStatus;
  threshold: AbsenceThreshold;
  q: string;
  sort: SortOrder;
}

export type StatusRow = StudentStatusRow & { rate: number | null };

type QueryParameters = Record<string, string | string[] | undefined>;

const getSingleParameter = (v: string | string[] | undefined) => (typeof v === 'string' ? v : Array.isArray(v) ? (v[0] ?? '') : '');
const selectOption = <T extends string>(v: string, rows: readonly T[], defaultValue: T): T => (rows.includes(v as T) ? (v as T) : defaultValue);

export function parseFilters(sp: QueryParameters): Filters {
  const d = period(Number(getSingleParameter(sp.period))) ?? getActivePeriod();
  const classroomId = Number(getSingleParameter(sp.class)) || 0;
  return {
    period: d,
    // Seçilen dönemde olmayan sınıf yok sayılır (dönem değiştirilince eski sınıf kalabilir).
    classroomId: listClassrooms(d.id).some((s) => s.id === classroomId) ? classroomId : 0,
    status: selectOption(getSingleParameter(sp.status), ['active', 'inactive', 'all'] as const, 'active'),
    threshold: selectOption(getSingleParameter(sp.threshold), ['', '5', '10', 'under_90'] as const, ''),
    q: getSingleParameter(sp.q).trim().slice(0, 100),
    sort: selectOption(getSingleParameter(sp.sort), ['name', 'class', 'rate', 'absences'] as const, 'name'),
  };
}

/**
 * Devam oranı (%) = (G + GK) / (G + Y + GK + İ).
 * Geç kalan geldi sayılır; izinli (İ) gelmemiş sayılır ama paydada kalır, yani izin de oranı düşürür.
 * Hiç yoklama kaydı yoksa null ("—").
 */
export function calculateAttendanceRate(r: { presentCount: number; absentCount: number; lateCount: number; excusedCount: number }): number | null {
  const total = r.presentCount + r.absentCount + r.lateCount + r.excusedCount;
  return total ? ((r.presentCount + r.lateCount) / total) * 100 : null;
}

const fullName = (r: StatusRow) => `${r.firstName} ${r.lastName}`;
const compareTurkishText = (a: string, b: string) => a.localeCompare(b, 'tr');

const SORT_COMPARATORS: Record<SortOrder, (a: StatusRow, b: StatusRow) => number> = {
  name: (a, b) => compareTurkishText(fullName(a), fullName(b)),
  class: (a, b) => compareTurkishText(a.classroomName, b.classroomName) || compareTurkishText(fullName(a), fullName(b)),
  // En düşük oran önce; kaydı olmayanlar sonda.
  rate: (a, b) => (a.rate ?? Infinity) - (b.rate ?? Infinity) || compareTurkishText(fullName(a), fullName(b)),
  absences: (a, b) => b.absentCount - a.absentCount || compareTurkishText(fullName(a), fullName(b)),
};

export function listStatusRows(f: Filters): StatusRow[] {
  const search = f.q.toLocaleLowerCase('tr');
  return listStudentStatuses({ periodId: f.period.id, classroomId: f.classroomId || undefined, status: f.status })
    .map((r) => ({ ...r, rate: calculateAttendanceRate(r) }))
    .filter((r) => !search || fullName(r).toLocaleLowerCase('tr').includes(search) || r.studentNumber === f.q)
    .filter((r) =>
      f.threshold === '5' ? r.absentCount >= 5 : f.threshold === '10' ? r.absentCount >= 10 : f.threshold === 'under_90' ? r.rate !== null && r.rate < 90 : true,
    )
    .sort(SORT_COMPARATORS[f.sort]);
}

/** Filtreleri URL sorgusuna çevirir; varsayılan değerler yazılmaz. `changes` ile tek alan değiştirilebilir. */
export function buildQueryString(f: Filters, changes: Partial<Record<'sort', SortOrder>> = {}): string {
  const isActive = getActivePeriod().id;
  const p = new URLSearchParams();
  const sort = changes.sort ?? f.sort;
  if (f.period.id !== isActive) p.set('period', String(f.period.id));
  if (f.classroomId) p.set('class', String(f.classroomId));
  if (f.status !== 'active') p.set('status', f.status);
  if (f.threshold) p.set('threshold', f.threshold);
  if (f.q) p.set('q', f.q);
  if (sort !== 'name') p.set('sort', sort);
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** "2026-2027 LGS Hazırlık" → "2026-2027-lgs-hazirlik" */
export function makeFileName(message: string): string {
  const turkishLetters: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
  return (
    message
      .toLocaleLowerCase('tr')
      .replace(/[çğıöşü]/g, (c) => turkishLetters[c])
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'period'
  );
}
