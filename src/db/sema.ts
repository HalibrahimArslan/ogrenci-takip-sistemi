import type { SQLiteDatabase } from 'expo-sqlite';

export const VERITABANI = 'ogrenci-takip.db';

/** Uygulama ilk açıldığında tabloları oluşturur. Yeni sürümlerde user_version artırılarak eklenir. */
export async function veritabaniHazirla(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const sat = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const surum = sat?.user_version ?? 0;

  if (surum < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS kurum_ayarlari (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        kurum_adi TEXT NOT NULL,
        aktif_kullanici_id INTEGER
      );

      CREATE TABLE IF NOT EXISTS kullanicilar (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ad TEXT NOT NULL,
        soyad TEXT NOT NULL,
        kullanici_adi TEXT NOT NULL UNIQUE,
        telefon TEXT,
        sifre_hash TEXT NOT NULL,
        tuz TEXT NOT NULL,
        rol TEXT NOT NULL CHECK (rol IN ('yonetici','ogretmen')),
        aktif INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS siniflar (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ad TEXT NOT NULL UNIQUE,
        sinif_ogretmeni_id INTEGER REFERENCES kullanicilar(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS ogrenciler (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sinif_id INTEGER NOT NULL REFERENCES siniflar(id),
        okul_no TEXT NOT NULL,
        ad TEXT NOT NULL,
        soyad TEXT NOT NULL,
        tc TEXT NOT NULL UNIQUE,
        okul TEXT NOT NULL,
        adres TEXT NOT NULL,
        anne_baba_durumu TEXT NOT NULL,
        aktif INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS veliler (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ad TEXT NOT NULL,
        soyad TEXT NOT NULL,
        telefon TEXT NOT NULL UNIQUE,
        sms_alsin INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS ogrenci_veli (
        ogrenci_id INTEGER NOT NULL REFERENCES ogrenciler(id) ON DELETE CASCADE,
        veli_id INTEGER NOT NULL REFERENCES veliler(id) ON DELETE CASCADE,
        yakinlik TEXT NOT NULL,
        PRIMARY KEY (ogrenci_id, veli_id)
      );

      CREATE TABLE IF NOT EXISTS dersler (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ad TEXT NOT NULL UNIQUE
      );

      CREATE TABLE IF NOT EXISTS ders_kayitlari (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sinif_id INTEGER NOT NULL REFERENCES siniflar(id),
        ders_id INTEGER NOT NULL REFERENCES dersler(id),
        ogretmen_id INTEGER NOT NULL REFERENCES kullanicilar(id),
        tarih TEXT NOT NULL,
        ders_saati INTEGER NOT NULL,
        konu TEXT NOT NULL,
        aciklama TEXT,
        odev TEXT,
        UNIQUE (sinif_id, tarih, ders_saati)
      );

      CREATE TABLE IF NOT EXISTS yoklamalar (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ogrenci_id INTEGER NOT NULL REFERENCES ogrenciler(id) ON DELETE CASCADE,
        tarih TEXT NOT NULL,
        durum TEXT NOT NULL CHECK (durum IN ('G','Y','GK','I')),
        alan_kullanici_id INTEGER REFERENCES kullanicilar(id),
        kayit_zamani TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        UNIQUE (ogrenci_id, tarih)
      );

      CREATE TABLE IF NOT EXISTS duyurular (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        yazar_id INTEGER REFERENCES kullanicilar(id),
        baslik TEXT NOT NULL,
        icerik TEXT NOT NULL,
        tum_kurum INTEGER NOT NULL DEFAULT 0,
        olusturma TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      CREATE TABLE IF NOT EXISTS duyuru_siniflari (
        duyuru_id INTEGER NOT NULL REFERENCES duyurular(id) ON DELETE CASCADE,
        sinif_id INTEGER NOT NULL REFERENCES siniflar(id) ON DELETE CASCADE,
        PRIMARY KEY (duyuru_id, sinif_id)
      );

      CREATE TABLE IF NOT EXISTS sms_kayitlari (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        gonderen_id INTEGER REFERENCES kullanicilar(id),
        veli_id INTEGER REFERENCES veliler(id) ON DELETE SET NULL,
        ogrenci_id INTEGER REFERENCES ogrenciler(id) ON DELETE SET NULL,
        duyuru_id INTEGER REFERENCES duyurular(id) ON DELETE SET NULL,
        telefon TEXT NOT NULL,
        metin TEXT NOT NULL,
        tur TEXT NOT NULL CHECK (tur IN ('devamsizlik','duyuru','odev')),
        ilgili_tarih TEXT,
        sonuc TEXT NOT NULL,
        tarih TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      CREATE INDEX IF NOT EXISTS ix_yoklama_tarih ON yoklamalar(tarih);
      CREATE INDEX IF NOT EXISTS ix_ogrenci_sinif ON ogrenciler(sinif_id);

      PRAGMA user_version = 1;
    `);
  }

  // Sürüm 2: "okul" ayarı "kurum" (dershane) olarak yeniden adlandırıldı.
  // Öğrencinin "okul" alanı, öğrencinin gittiği okul olarak kalır.
  if (surum < 2) {
    const eski = await db.getFirstAsync("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'okul_ayarlari'");
    if (eski) {
      await db.execAsync(`
        ALTER TABLE okul_ayarlari RENAME TO kurum_ayarlari;
        ALTER TABLE kurum_ayarlari RENAME COLUMN okul_adi TO kurum_adi;
        ALTER TABLE duyurular RENAME COLUMN tum_okul TO tum_kurum;
      `);
    }
    await db.execAsync('PRAGMA user_version = 2;');
  }
}
