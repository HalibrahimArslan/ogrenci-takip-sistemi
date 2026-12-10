// Öğrenci durum paneli: filtreleri çözme, devam oranı, süzme ve sıralama. Sayfa ve CSV aynı mantığı kullanır.
import 'server-only';
import { aktifDonem, donem, ogrenciDurumlari, siniflar, type Donem, type OgrenciDurumuSatiri } from '@/lib/sorgular';

export type Esik = '' | '5' | '10' | 'oran90';
export type Siralama = 'ad' | 'sinif' | 'oran' | 'gelmedi';
type Durum = 'aktif' | 'pasif' | 'hepsi';

export interface Filtre {
  donem: Donem;
  sinifId: number;
  durum: Durum;
  esik: Esik;
  q: string;
  sirala: Siralama;
}

export type DurumSatiri = OgrenciDurumuSatiri & { oran: number | null };

type Parametreler = Record<string, string | string[] | undefined>;

const tek = (v: string | string[] | undefined) => (typeof v === 'string' ? v : Array.isArray(v) ? (v[0] ?? '') : '');
const secenek = <T extends string>(v: string, liste: readonly T[], varsayilan: T): T => (liste.includes(v as T) ? (v as T) : varsayilan);

export function filtreCoz(sp: Parametreler): Filtre {
  const d = donem(Number(tek(sp.donem))) ?? aktifDonem();
  const sinifId = Number(tek(sp.sinif)) || 0;
  return {
    donem: d,
    // Seçilen dönemde olmayan sınıf yok sayılır (dönem değiştirilince eski sınıf kalabilir).
    sinifId: siniflar(d.id).some((s) => s.id === sinifId) ? sinifId : 0,
    durum: secenek(tek(sp.durum), ['aktif', 'pasif', 'hepsi'] as const, 'aktif'),
    esik: secenek(tek(sp.esik), ['', '5', '10', 'oran90'] as const, ''),
    q: tek(sp.q).trim().slice(0, 100),
    sirala: secenek(tek(sp.sirala), ['ad', 'sinif', 'oran', 'gelmedi'] as const, 'ad'),
  };
}

/**
 * Devam oranı (%) = (G + GK) / (G + Y + GK + İ).
 * Geç kalan geldi sayılır; izinli (İ) gelmemiş sayılır ama paydada kalır, yani izin de oranı düşürür.
 * Hiç yoklama kaydı yoksa null ("—").
 */
export function devamOrani(r: { g: number; y: number; gk: number; i: number }): number | null {
  const toplam = r.g + r.y + r.gk + r.i;
  return toplam ? ((r.g + r.gk) / toplam) * 100 : null;
}

const ad = (r: DurumSatiri) => `${r.ad} ${r.soyad}`;
const harf = (a: string, b: string) => a.localeCompare(b, 'tr');

const SIRALAYICILAR: Record<Siralama, (a: DurumSatiri, b: DurumSatiri) => number> = {
  ad: (a, b) => harf(ad(a), ad(b)),
  sinif: (a, b) => harf(a.sinif_adi, b.sinif_adi) || harf(ad(a), ad(b)),
  // En düşük oran önce; kaydı olmayanlar sonda.
  oran: (a, b) => (a.oran ?? Infinity) - (b.oran ?? Infinity) || harf(ad(a), ad(b)),
  gelmedi: (a, b) => b.y - a.y || harf(ad(a), ad(b)),
};

export function durumListesi(f: Filtre): DurumSatiri[] {
  const ara = f.q.toLocaleLowerCase('tr');
  return ogrenciDurumlari({ donemId: f.donem.id, sinifId: f.sinifId || undefined, durum: f.durum })
    .map((r) => ({ ...r, oran: devamOrani(r) }))
    .filter((r) => !ara || ad(r).toLocaleLowerCase('tr').includes(ara) || r.okul_no === f.q)
    .filter((r) =>
      f.esik === '5' ? r.y >= 5 : f.esik === '10' ? r.y >= 10 : f.esik === 'oran90' ? r.oran !== null && r.oran < 90 : true,
    )
    .sort(SIRALAYICILAR[f.sirala]);
}

/** Filtreleri URL sorgusuna çevirir; varsayılan değerler yazılmaz. `degisen` ile tek alan değiştirilebilir. */
export function sorguMetni(f: Filtre, degisen: Partial<Record<'sirala', Siralama>> = {}): string {
  const aktif = aktifDonem().id;
  const p = new URLSearchParams();
  const sirala = degisen.sirala ?? f.sirala;
  if (f.donem.id !== aktif) p.set('donem', String(f.donem.id));
  if (f.sinifId) p.set('sinif', String(f.sinifId));
  if (f.durum !== 'aktif') p.set('durum', f.durum);
  if (f.esik) p.set('esik', f.esik);
  if (f.q) p.set('q', f.q);
  if (sirala !== 'ad') p.set('sirala', sirala);
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** "2026-2027 LGS Hazırlık" → "2026-2027-lgs-hazirlik" */
export function dosyaAdi(metin: string): string {
  const harfler: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
  return (
    metin
      .toLocaleLowerCase('tr')
      .replace(/[çğıöşü]/g, (c) => harfler[c])
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'donem'
  );
}
