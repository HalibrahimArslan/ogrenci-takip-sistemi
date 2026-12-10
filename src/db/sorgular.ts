import type { SQLiteDatabase } from 'expo-sqlite';
import type { Durum } from '../theme';
import type { Ders, DersKaydi, Duyuru, Kullanici, Ogrenci, Sinif, Veli } from './tipler';

// ---------- Sınıflar ----------

export function siniflariGetir(db: SQLiteDatabase): Promise<Sinif[]> {
  return db.getAllAsync<Sinif>(`
    SELECT s.*, k.ad || ' ' || k.soyad AS ogretmen_adi,
      (SELECT COUNT(*) FROM ogrenciler o WHERE o.sinif_id = s.id AND o.aktif = 1) AS ogrenci_sayisi
    FROM siniflar s LEFT JOIN kullanicilar k ON k.id = s.sinif_ogretmeni_id
    ORDER BY s.ad`);
}

/** Yönetici tüm sınıfları, öğretmen yalnızca sınıf öğretmeni olduğu sınıfları görür. */
export async function yetkiliSiniflar(db: SQLiteDatabase, kullanici: Kullanici): Promise<Sinif[]> {
  const hepsi = await siniflariGetir(db);
  return kullanici.rol === 'yonetici' ? hepsi : hepsi.filter((s) => s.sinif_ogretmeni_id === kullanici.id);
}

// ---------- Öğrenciler ----------

export function sinifOgrencileri(db: SQLiteDatabase, sinifId: number): Promise<Ogrenci[]> {
  return db.getAllAsync<Ogrenci>(
    `SELECT * FROM ogrenciler WHERE sinif_id = ? AND aktif = 1
     ORDER BY CAST(okul_no AS INTEGER), ad, soyad`,
    sinifId,
  );
}

export function ogrenciGetir(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Ogrenci>(
    `SELECT o.*, s.ad AS sinif_adi FROM ogrenciler o JOIN siniflar s ON s.id = o.sinif_id WHERE o.id = ?`,
    id,
  );
}

export function ogrenciVelileri(db: SQLiteDatabase, ogrenciId: number): Promise<Veli[]> {
  return db.getAllAsync<Veli>(
    `SELECT v.*, ov.yakinlik FROM veliler v JOIN ogrenci_veli ov ON ov.veli_id = v.id
     WHERE ov.ogrenci_id = ? ORDER BY ov.yakinlik`,
    ogrenciId,
  );
}

// ---------- Yoklama ----------

export async function yoklamaGetir(db: SQLiteDatabase, sinifId: number, tarih: string) {
  const satirlar = await db.getAllAsync<{ ogrenci_id: number; durum: Durum; kayit_zamani: string }>(
    `SELECT y.ogrenci_id, y.durum, y.kayit_zamani FROM yoklamalar y
     JOIN ogrenciler o ON o.id = y.ogrenci_id
     WHERE o.sinif_id = ? AND y.tarih = ?`,
    sinifId,
    tarih,
  );
  return satirlar;
}

export async function yoklamaKaydet(
  db: SQLiteDatabase,
  tarih: string,
  durumlar: Record<number, Durum>,
  kullaniciId: number,
) {
  await db.withTransactionAsync(async () => {
    for (const [ogrenciId, durum] of Object.entries(durumlar)) {
      await db.runAsync(
        `INSERT INTO yoklamalar (ogrenci_id, tarih, durum, alan_kullanici_id) VALUES (?, ?, ?, ?)
         ON CONFLICT(ogrenci_id, tarih) DO UPDATE SET
           durum = excluded.durum, alan_kullanici_id = excluded.alan_kullanici_id,
           kayit_zamani = datetime('now','localtime')`,
        Number(ogrenciId),
        tarih,
        durum,
        kullaniciId,
      );
    }
  });
}

export interface SinifYoklamaOzeti {
  sinif: Sinif;
  alindi: boolean;
  gelmeyen: number;
  smsBekleyen: number;
}

/** Bir günün sınıf bazında yoklama özeti (alındı mı, kaç devamsız, kaçının velisine SMS açılmadı). */
export async function gunOzeti(db: SQLiteDatabase, tarih: string, siniflar: Sinif[]): Promise<SinifYoklamaOzeti[]> {
  const satirlar = await db.getAllAsync<{ sinif_id: number; kayit: number; gelmeyen: number; sms_bekleyen: number }>(
    `SELECT o.sinif_id,
       COUNT(y.id) AS kayit,
       SUM(CASE WHEN y.durum = 'Y' THEN 1 ELSE 0 END) AS gelmeyen,
       SUM(CASE WHEN y.durum = 'Y' AND NOT EXISTS (
         SELECT 1 FROM sms_kayitlari s WHERE s.ogrenci_id = o.id AND s.tur = 'devamsizlik' AND s.ilgili_tarih = y.tarih
           AND s.sonuc != 'iptal'
       ) THEN 1 ELSE 0 END) AS sms_bekleyen
     FROM ogrenciler o LEFT JOIN yoklamalar y ON y.ogrenci_id = o.id AND y.tarih = ?
     WHERE o.aktif = 1 GROUP BY o.sinif_id`,
    tarih,
  );
  const harita = new Map(satirlar.map((s) => [s.sinif_id, s]));
  return siniflar.map((sinif) => {
    const s = harita.get(sinif.id);
    return {
      sinif,
      alindi: (s?.kayit ?? 0) > 0,
      gelmeyen: s?.gelmeyen ?? 0,
      smsBekleyen: s?.sms_bekleyen ?? 0,
    };
  });
}

export function gelmeyenler(db: SQLiteDatabase, tarih: string, sinifIdleri?: number[]) {
  const filtre = sinifIdleri ? `AND o.sinif_id IN (${sinifIdleri.map(() => '?').join(',') || 'NULL'})` : '';
  return db.getAllAsync<{ id: number; ad: string; soyad: string; sinif_adi: string; sms_sayisi: number }>(
    `SELECT o.id, o.ad, o.soyad, s.ad AS sinif_adi,
       (SELECT COUNT(*) FROM sms_kayitlari k WHERE k.ogrenci_id = o.id AND k.tur = 'devamsizlik'
          AND k.ilgili_tarih = y.tarih AND k.sonuc != 'iptal') AS sms_sayisi
     FROM yoklamalar y JOIN ogrenciler o ON o.id = y.ogrenci_id JOIN siniflar s ON s.id = o.sinif_id
     WHERE y.tarih = ? AND y.durum = 'Y' ${filtre}
     ORDER BY s.ad, o.ad`,
    tarih,
    ...(sinifIdleri ?? []),
  );
}

export async function devamsizlikSayilari(db: SQLiteDatabase, ogrenciId: number) {
  const satirlar = await db.getAllAsync<{ durum: Durum; adet: number }>(
    `SELECT durum, COUNT(*) AS adet FROM yoklamalar WHERE ogrenci_id = ? GROUP BY durum`,
    ogrenciId,
  );
  const sonuc: Record<Durum, number> = { G: 0, Y: 0, GK: 0, I: 0 };
  satirlar.forEach((s) => (sonuc[s.durum] = s.adet));
  return sonuc;
}

// ---------- Dersler ----------

export function dersleriGetir(db: SQLiteDatabase): Promise<Ders[]> {
  return db.getAllAsync<Ders>('SELECT * FROM dersler ORDER BY ad');
}

export function dersKayitlari(db: SQLiteDatabase, ogretmenId?: number) {
  return db.getAllAsync<DersKaydi>(
    `SELECT dk.*, s.ad AS sinif_adi, d.ad AS ders_adi, k.ad || ' ' || k.soyad AS ogretmen_adi
     FROM ders_kayitlari dk
     JOIN siniflar s ON s.id = dk.sinif_id JOIN dersler d ON d.id = dk.ders_id
     JOIN kullanicilar k ON k.id = dk.ogretmen_id
     ${ogretmenId ? 'WHERE dk.ogretmen_id = ?' : ''}
     ORDER BY dk.tarih DESC, dk.ders_saati DESC LIMIT 200`,
    ...(ogretmenId ? [ogretmenId] : []),
  );
}

// ---------- Duyurular ----------

export function duyurulariGetir(db: SQLiteDatabase, yazarId?: number) {
  return db.getAllAsync<Duyuru>(
    `SELECT d.*, k.ad || ' ' || k.soyad AS yazar_adi,
       CASE WHEN d.tum_kurum = 1 THEN 'Tüm kurum' ELSE
         (SELECT group_concat(s.ad, ', ') FROM duyuru_siniflari ds JOIN siniflar s ON s.id = ds.sinif_id
          WHERE ds.duyuru_id = d.id) END AS hedef,
       (SELECT COUNT(*) FROM sms_kayitlari sk WHERE sk.duyuru_id = d.id AND sk.sonuc != 'iptal') AS sms_sayisi
     FROM duyurular d LEFT JOIN kullanicilar k ON k.id = d.yazar_id
     ${yazarId ? 'WHERE d.yazar_id = ?' : ''}
     ORDER BY d.olusturma DESC`,
    ...(yazarId ? [yazarId] : []),
  );
}

export interface Alici {
  veli_id: number;
  ad: string;
  telefon: string;
}

/** Seçilen sınıflardaki (veya tüm kurumdaki) aktif öğrencilerin SMS alan velileri, telefon numarasına göre tekil. */
export function sinifVelileri(db: SQLiteDatabase, sinifIdleri: number[] | 'hepsi'): Promise<Alici[]> {
  const filtre = sinifIdleri === 'hepsi' ? '' : `AND o.sinif_id IN (${sinifIdleri.map(() => '?').join(',') || 'NULL'})`;
  return db.getAllAsync<Alici>(
    `SELECT v.id AS veli_id, v.ad || ' ' || v.soyad AS ad, v.telefon
     FROM veliler v JOIN ogrenci_veli ov ON ov.veli_id = v.id JOIN ogrenciler o ON o.id = ov.ogrenci_id
     WHERE o.aktif = 1 AND v.sms_alsin = 1 ${filtre}
     GROUP BY v.telefon ORDER BY v.ad`,
    ...(sinifIdleri === 'hepsi' ? [] : sinifIdleri),
  );
}

export function smsKaydet(
  db: SQLiteDatabase,
  k: {
    gonderenId: number;
    veliId: number | null;
    ogrenciId?: number | null;
    duyuruId?: number | null;
    telefon: string;
    metin: string;
    tur: 'devamsizlik' | 'duyuru' | 'odev';
    ilgiliTarih?: string | null;
    sonuc: string;
  },
) {
  return db.runAsync(
    `INSERT INTO sms_kayitlari (gonderen_id, veli_id, ogrenci_id, duyuru_id, telefon, metin, tur, ilgili_tarih, sonuc)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    k.gonderenId,
    k.veliId,
    k.ogrenciId ?? null,
    k.duyuruId ?? null,
    k.telefon,
    k.metin,
    k.tur,
    k.ilgiliTarih ?? null,
    k.sonuc,
  );
}

// ---------- Kullanıcılar ----------

export function kullanicilariGetir(db: SQLiteDatabase): Promise<Kullanici[]> {
  return db.getAllAsync<Kullanici>(
    'SELECT id, ad, soyad, kullanici_adi, telefon, rol, aktif FROM kullanicilar ORDER BY aktif DESC, ad, soyad',
  );
}
