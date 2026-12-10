// Tarihler veritabanında 'YYYY-MM-DD' metni olarak tutulur (Türkiye saati).

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

const iki = (n: number) => String(n).padStart(2, '0');

/** Bugünün tarihi, Türkiye saatine göre (sunucu hangi saat diliminde olursa olsun). */
export function bugun(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
}

function coz(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function gecerliTarih(s: string | undefined | null): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(coz(s).getTime());
}

export function gunEkle(iso: string, gun: number): string {
  const d = coz(iso);
  d.setUTCDate(d.getUTCDate() + gun);
  return `${d.getUTCFullYear()}-${iki(d.getUTCMonth() + 1)}-${iki(d.getUTCDate())}`;
}

/** 10 Aralık Perşembe */
export function uzunTarih(iso: string): string {
  const d = coz(iso);
  return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${GUNLER[d.getUTCDay()]}`;
}

/** 10.12.2026 */
export function kisaTarih(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

/** SQLite datetime('now','localtime') çıktısını 10.12.2026 14:05 biçimine çevirir. */
export function tarihSaat(s: string): string {
  const [t, saat = ''] = s.split(' ');
  return `${kisaTarih(t)} ${saat.slice(0, 5)}`.trim();
}

export function selamla(): string {
  const s = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: 'numeric', hour12: false }).format(new Date()));
  if (s < 12) return 'Günaydın';
  if (s < 18) return 'İyi günler';
  return 'İyi akşamlar';
}
