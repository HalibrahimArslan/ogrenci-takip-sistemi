// Tarihler veritabanında 'YYYY-MM-DD' metni olarak tutulur (Türkiye saati).

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

const padTwo = (n: number) => String(n).padStart(2, '0');

/** Bugünün tarihi, Türkiye saatine göre (sunucu hangi saat diliminde olursa olsun). */
export function getToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
}

function parseDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function isValidDate(s: string | undefined | null): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parseDate(s).getTime());
}

export function addDays(iso: string, day: number): string {
  const d = parseDate(iso);
  d.setUTCDate(d.getUTCDate() + day);
  return `${d.getUTCFullYear()}-${padTwo(d.getUTCMonth() + 1)}-${padTwo(d.getUTCDate())}`;
}

/** 10 Aralık Perşembe */
export function formatLongDate(iso: string): string {
  const d = parseDate(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${DAYS[d.getUTCDay()]}`;
}

/** 10.12.2026 */
export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

/** SQLite datetime('now','localtime') çıktısını 10.12.2026 14:05 biçimine çevirir. */
export function formatDateTime(s: string): string {
  const [t, lessonNumber = ''] = s.split(' ');
  return `${formatShortDate(t)} ${lessonNumber.slice(0, 5)}`.trim();
}

export function getGreeting(): string {
  const s = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: 'numeric', hour12: false }).format(new Date()));
  if (s < 12) return 'Günaydın';
  if (s < 18) return 'İyi günler';
  return 'İyi akşamlar';
}
