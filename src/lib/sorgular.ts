import 'server-only';
import { bir, hepsi } from './db';
import type { DersKaydi, Durum, Kullanici, Ogrenci, Sinif, Veli } from './tipler';

const yer = (n: number) => Array.from({ length: n }, () => '?').join(',') || 'NULL';

// ---------- Dönemler ----------

export interface Donem {
  id: number;
  ad: string;
  baslangic: string;
  bitis: string;
  durum: 'aktif' | 'arsiv';
}

/** Aktif dönem. Şema geçişi her zaman bir aktif dönem oluşturur. */
export function aktifDonem(): Donem {
  const d = bir<Donem>("SELECT id, ad, baslangic, bitis, durum FROM donemler WHERE durum = 'aktif'");
  if (!d) throw new Error('Aktif dönem bulunamadı.');
  return d;
}

export function donemler(): (Donem & { sinif_sayisi: number; ogrenci_sayisi: number })[] {
  return hepsi(`
    SELECT d.id, d.ad, d.baslangic, d.bitis, d.durum,
      (SELECT COUNT(*) FROM siniflar s WHERE s.donem_id = d.id) AS sinif_sayisi,
      (SELECT COUNT(DISTINCT sk.ogrenci_id) FROM sinif_kayitlari sk JOIN siniflar s ON s.id = sk.sinif_id WHERE s.donem_id = d.id) AS ogrenci_sayisi
    FROM donemler d ORDER BY d.baslangic DESC, d.id DESC`);
}

/** Sınıf aktif dönemde mi? Arşivdeki sınıflara yazma yapılmaz. */
export function aktifSinifMi(sinifId: number): boolean {
  return !!bir("SELECT s.id FROM siniflar s JOIN donemler d ON d.id = s.donem_id WHERE s.id = ? AND d.durum = 'aktif'", sinifId);
}

// ---------- Sınıflar ----------

/** Bir dönemin sınıfları (varsayılan: aktif dönem). */
export function siniflar(donemId: number = aktifDonem().id): Sinif[] {
  return hepsi<Sinif>(
    `SELECT s.id, s.ad, s.sinif_ogretmeni_id, k.ad || ' ' || k.soyad AS ogretmen_adi,
      (SELECT COUNT(*) FROM ogrenciler o WHERE o.sinif_id = s.id AND o.aktif = 1) AS ogrenci_sayisi
    FROM siniflar s LEFT JOIN kullanicilar k ON k.id = s.sinif_ogretmeni_id
    WHERE s.donem_id = ?
    ORDER BY s.ad`,
    donemId,
  );
}

/** Aktif dönemde: yönetici tüm sınıfları, öğretmen yalnızca sınıf öğretmeni olduğu sınıfları görür. */
export function yetkiliSiniflar(k: Kullanici): Sinif[] {
  const s = siniflar();
  return k.rol === 'yonetici' ? s : s.filter((x) => x.sinif_ogretmeni_id === k.id);
}

export function sinifaYetkili(k: Kullanici, sinifId: number): boolean {
  return yetkiliSiniflar(k).some((s) => s.id === sinifId);
}

export function sinifOgrencileri(sinifId: number): Ogrenci[] {
  return hepsi<Ogrenci>(
    `SELECT * FROM ogrenciler WHERE sinif_id = ? AND aktif = 1 ORDER BY CAST(okul_no AS INTEGER), ad, soyad`,
    sinifId,
  );
}

export function ogrenci(id: number): Ogrenci | undefined {
  return bir<Ogrenci>(`SELECT o.*, s.ad AS sinif_adi FROM ogrenciler o JOIN siniflar s ON s.id = o.sinif_id WHERE o.id = ?`, id);
}

export function ogrenciVelileri(ogrenciId: number): Veli[] {
  return hepsi<Veli>(
    `SELECT v.*, ov.yakinlik FROM veliler v JOIN ogrenci_veli ov ON ov.veli_id = v.id WHERE ov.ogrenci_id = ? ORDER BY ov.yakinlik`,
    ogrenciId,
  );
}

export function yoklama(sinifId: number, tarih: string) {
  return hepsi<{ ogrenci_id: number; durum: Durum; kayit_zamani: string }>(
    `SELECT y.ogrenci_id, y.durum, y.kayit_zamani FROM yoklamalar y JOIN ogrenciler o ON o.id = y.ogrenci_id
     WHERE o.sinif_id = ? AND y.tarih = ?`,
    sinifId,
    tarih,
  );
}

export interface SinifOzeti {
  sinif: Sinif;
  alindi: boolean;
  gelmeyen: number;
  bildirimBekleyen: number;
}

export function gunOzeti(tarih: string, liste: Sinif[]): SinifOzeti[] {
  const satirlar = hepsi<{ sinif_id: number; kayit: number; gelmeyen: number; bekleyen: number }>(
    `SELECT o.sinif_id, COUNT(y.id) AS kayit,
       SUM(CASE WHEN y.durum = 'Y' THEN 1 ELSE 0 END) AS gelmeyen,
       SUM(CASE WHEN y.durum = 'Y' AND NOT EXISTS (
         SELECT 1 FROM bildirimler b WHERE b.ogrenci_id = o.id AND b.tur = 'devamsizlik' AND b.ilgili_tarih = y.tarih AND b.sonuc != 'hata'
       ) THEN 1 ELSE 0 END) AS bekleyen
     FROM ogrenciler o LEFT JOIN yoklamalar y ON y.ogrenci_id = o.id AND y.tarih = ?
     WHERE o.aktif = 1 GROUP BY o.sinif_id`,
    tarih,
  );
  const m = new Map(satirlar.map((s) => [s.sinif_id, s]));
  return liste.map((sinif) => {
    const s = m.get(sinif.id);
    return { sinif, alindi: (s?.kayit ?? 0) > 0, gelmeyen: s?.gelmeyen ?? 0, bildirimBekleyen: s?.bekleyen ?? 0 };
  });
}

export function gelmeyenler(tarih: string, sinifIdleri?: number[]) {
  const filtre = sinifIdleri ? `AND o.sinif_id IN (${yer(sinifIdleri.length)})` : `AND s.donem_id = ${aktifDonem().id}`;
  return hepsi<{ id: number; ad: string; soyad: string; sinif_adi: string; sinif_id: number; bildirim: number }>(
    `SELECT o.id, o.ad, o.soyad, s.ad AS sinif_adi, s.id AS sinif_id,
       (SELECT COUNT(*) FROM bildirimler b WHERE b.ogrenci_id = o.id AND b.tur = 'devamsizlik'
          AND b.ilgili_tarih = y.tarih AND b.sonuc != 'hata') AS bildirim
     FROM yoklamalar y JOIN ogrenciler o ON o.id = y.ogrenci_id JOIN siniflar s ON s.id = o.sinif_id
     WHERE y.tarih = ? AND y.durum = 'Y' ${filtre} ORDER BY s.ad, o.ad`,
    tarih,
    ...(sinifIdleri ?? []),
  );
}

export function devamsizlikSayilari(ogrenciId: number): Record<Durum, number> {
  const r: Record<Durum, number> = { G: 0, Y: 0, GK: 0, I: 0 };
  hepsi<{ durum: Durum; adet: number }>('SELECT durum, COUNT(*) AS adet FROM yoklamalar WHERE ogrenci_id = ? GROUP BY durum', ogrenciId).forEach(
    (s) => (r[s.durum] = s.adet),
  );
  return r;
}

export function dersler() {
  return hepsi<{ id: number; ad: string }>('SELECT * FROM dersler ORDER BY ad');
}

export function dersKayitlari(ogretmenId?: number): DersKaydi[] {
  return hepsi<DersKaydi>(
    `SELECT dk.*, s.ad AS sinif_adi, d.ad AS ders_adi, k.ad || ' ' || k.soyad AS ogretmen_adi
     FROM ders_kayitlari dk JOIN siniflar s ON s.id = dk.sinif_id JOIN dersler d ON d.id = dk.ders_id
     JOIN kullanicilar k ON k.id = dk.ogretmen_id
     WHERE s.donem_id = ? ${ogretmenId ? 'AND dk.ogretmen_id = ?' : ''}
     ORDER BY dk.tarih DESC, dk.ders_saati DESC LIMIT 200`,
    aktifDonem().id,
    ...(ogretmenId ? [ogretmenId] : []),
  );
}

export interface Alici {
  veli_id: number;
  ad: string;
  telefon: string;
}

/** Seçilen sınıflardaki (veya tüm kurumdaki) aktif öğrencilerin bildirim alan velileri, telefona göre tekil. */
export function sinifVelileri(hedef: number[] | 'hepsi'): Alici[] {
  const filtre =
    hedef === 'hepsi'
      ? `AND o.sinif_id IN (SELECT id FROM siniflar WHERE donem_id = ${aktifDonem().id})`
      : `AND o.sinif_id IN (${yer(hedef.length)})`;
  return hepsi<Alici>(
    `SELECT MIN(v.id) AS veli_id, MIN(v.ad || ' ' || v.soyad) AS ad, v.telefon
     FROM veliler v JOIN ogrenci_veli ov ON ov.veli_id = v.id JOIN ogrenciler o ON o.id = ov.ogrenci_id
     WHERE o.aktif = 1 AND v.sms_alsin = 1 ${filtre}
     GROUP BY v.telefon ORDER BY ad`,
    ...(hedef === 'hepsi' ? [] : hedef),
  );
}

export function kullanicilar(): Kullanici[] {
  return hepsi<Kullanici>('SELECT id, ad, soyad, kullanici_adi, telefon, rol, aktif FROM kullanicilar ORDER BY aktif DESC, ad, soyad');
}
