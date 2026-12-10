// Tarihler veritabanında 'YYYY-MM-DD' metni olarak tutulur (yerel saat).

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

const iki = (n: number) => String(n).padStart(2, '0');

export function isoTarih(d: Date): string {
  return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
}

export function bugun(): string {
  return isoTarih(new Date());
}

function coz(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function gunEkle(iso: string, gun: number): string {
  const d = coz(iso);
  d.setDate(d.getDate() + gun);
  return isoTarih(d);
}

/** 10 Aralık Perşembe */
export function uzunTarih(iso: string): string {
  const d = coz(iso);
  return `${d.getDate()} ${AYLAR[d.getMonth()]} ${GUNLER[d.getDay()]}`;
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
  const s = new Date().getHours();
  if (s < 12) return 'Günaydın';
  if (s < 18) return 'İyi günler';
  return 'İyi akşamlar';
}
