import 'server-only';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/**
 * Tek SQLite dosyası (Node'un yerleşik node:sqlite modülü; ek paket gerekmez).
 * Yol DB_PATH ile değiştirilebilir; varsayılan ./data/ogrenci-takip.db
 */
const DOSYA = process.env.DB_PATH ?? path.join(process.cwd(), 'data', 'ogrenci-takip.db');

type Global = typeof globalThis & { __db?: DatabaseSync };

function ac(): DatabaseSync {
  mkdirSync(path.dirname(DOSYA), { recursive: true });
  const db = new DatabaseSync(DOSYA);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  gocUygula(db);
  return db;
}

/** Bağlantı ilk kullanımda açılır (derleme sırasında değil). Geliştirmede yeniden yüklemede tekrar açılmaz. */
function vt(): DatabaseSync {
  const g = globalThis as Global;
  return (g.__db ??= ac());
}

/** Şema sürümleri. Yeni değişiklik = listenin sonuna yeni bir adım. */
const GOCLER: string[] = [
  `
  CREATE TABLE kurum_ayarlari (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    kurum_adi TEXT NOT NULL
  );
  CREATE TABLE kullanicilar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad TEXT NOT NULL,
    soyad TEXT NOT NULL,
    kullanici_adi TEXT NOT NULL UNIQUE,
    telefon TEXT,
    sifre_hash TEXT NOT NULL,
    rol TEXT NOT NULL CHECK (rol IN ('yonetici','ogretmen')),
    aktif INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE oturumlar (
    token TEXT PRIMARY KEY,
    kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
    bitis TEXT NOT NULL
  );
  CREATE TABLE siniflar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad TEXT NOT NULL UNIQUE,
    sinif_ogretmeni_id INTEGER REFERENCES kullanicilar(id) ON DELETE SET NULL
  );
  CREATE TABLE ogrenciler (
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
  CREATE TABLE veliler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad TEXT NOT NULL,
    soyad TEXT NOT NULL,
    telefon TEXT NOT NULL UNIQUE,
    sms_alsin INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE ogrenci_veli (
    ogrenci_id INTEGER NOT NULL REFERENCES ogrenciler(id) ON DELETE CASCADE,
    veli_id INTEGER NOT NULL REFERENCES veliler(id) ON DELETE CASCADE,
    yakinlik TEXT NOT NULL,
    PRIMARY KEY (ogrenci_id, veli_id)
  );
  CREATE TABLE dersler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad TEXT NOT NULL UNIQUE
  );
  CREATE TABLE ders_kayitlari (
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
  CREATE TABLE yoklamalar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ogrenci_id INTEGER NOT NULL REFERENCES ogrenciler(id) ON DELETE CASCADE,
    tarih TEXT NOT NULL,
    durum TEXT NOT NULL CHECK (durum IN ('G','Y','GK','I')),
    alan_kullanici_id INTEGER REFERENCES kullanicilar(id),
    kayit_zamani TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    UNIQUE (ogrenci_id, tarih)
  );
  CREATE TABLE duyurular (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    yazar_id INTEGER REFERENCES kullanicilar(id),
    baslik TEXT NOT NULL,
    icerik TEXT NOT NULL,
    tum_kurum INTEGER NOT NULL DEFAULT 0,
    olusturma TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );
  CREATE TABLE duyuru_siniflari (
    duyuru_id INTEGER NOT NULL REFERENCES duyurular(id) ON DELETE CASCADE,
    sinif_id INTEGER NOT NULL REFERENCES siniflar(id) ON DELETE CASCADE,
    PRIMARY KEY (duyuru_id, sinif_id)
  );
  CREATE TABLE bildirimler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gonderen_id INTEGER REFERENCES kullanicilar(id),
    veli_id INTEGER REFERENCES veliler(id) ON DELETE SET NULL,
    ogrenci_id INTEGER REFERENCES ogrenciler(id) ON DELETE SET NULL,
    duyuru_id INTEGER REFERENCES duyurular(id) ON DELETE SET NULL,
    telefon TEXT NOT NULL,
    metin TEXT NOT NULL,
    tur TEXT NOT NULL CHECK (tur IN ('devamsizlik','duyuru','odev')),
    kanal TEXT NOT NULL CHECK (kanal IN ('whatsapp','sms')),
    ilgili_tarih TEXT,
    sonuc TEXT NOT NULL,
    hata TEXT,
    tarih TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );
  CREATE INDEX ix_yoklama_tarih ON yoklamalar(tarih);
  CREATE INDEX ix_ogrenci_sinif ON ogrenciler(sinif_id);
  `,
  // 2: Dönemler. Sınıflar döneme bağlanır; öğrencinin hangi dönemde hangi sınıfta olduğu sinif_kayitlari'nda.
  // Mevcut veriler "Mevcut dönem" adlı aktif döneme bağlanır.
  `
  CREATE TABLE donemler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad TEXT NOT NULL,
    baslangic TEXT NOT NULL,
    bitis TEXT NOT NULL,
    durum TEXT NOT NULL CHECK (durum IN ('aktif','arsiv')),
    olusturma TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );
  CREATE UNIQUE INDEX ix_tek_aktif_donem ON donemler(durum) WHERE durum = 'aktif';
  INSERT INTO donemler (ad, baslangic, bitis, durum)
    VALUES ('Mevcut dönem', date('now','localtime','start of month'), date('now','localtime','start of month','+10 months','-1 day'), 'aktif');

  CREATE TABLE siniflar_yeni (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    donem_id INTEGER NOT NULL REFERENCES donemler(id),
    ad TEXT NOT NULL,
    sinif_ogretmeni_id INTEGER REFERENCES kullanicilar(id) ON DELETE SET NULL,
    kopya_kaynagi_id INTEGER,
    UNIQUE (donem_id, ad)
  );
  INSERT INTO siniflar_yeni (id, donem_id, ad, sinif_ogretmeni_id)
    SELECT id, (SELECT id FROM donemler WHERE durum = 'aktif'), ad, sinif_ogretmeni_id FROM siniflar;
  DROP TABLE siniflar;
  ALTER TABLE siniflar_yeni RENAME TO siniflar;
  CREATE INDEX ix_sinif_donem ON siniflar(donem_id);

  CREATE TABLE sinif_kayitlari (
    ogrenci_id INTEGER NOT NULL REFERENCES ogrenciler(id) ON DELETE CASCADE,
    sinif_id INTEGER NOT NULL REFERENCES siniflar(id) ON DELETE CASCADE,
    baslangic TEXT NOT NULL DEFAULT (date('now','localtime')),
    bitis TEXT,
    ayrilma_nedeni TEXT CHECK (ayrilma_nedeni IN ('aktarildi','ayrildi','sinif_degisti')),
    PRIMARY KEY (ogrenci_id, sinif_id)
  );
  INSERT INTO sinif_kayitlari (ogrenci_id, sinif_id) SELECT id, sinif_id FROM ogrenciler;

  ALTER TABLE duyurular ADD COLUMN donem_id INTEGER REFERENCES donemler(id);
  UPDATE duyurular SET donem_id = (SELECT id FROM donemler WHERE durum = 'aktif');
  `,
];

function gocUygula(d: DatabaseSync) {
  const { user_version: surum } = d.prepare('PRAGMA user_version').get() as { user_version: number };
  if (surum >= GOCLER.length) return;
  // Tablo yeniden kurulurken (DROP + RENAME) yabancı anahtar denetimi geçici olarak kapatılır.
  d.exec('PRAGMA foreign_keys = OFF');
  try {
    for (let i = surum; i < GOCLER.length; i++) {
      d.exec('BEGIN');
      try {
        d.exec(GOCLER[i]);
        const hata = d.prepare('PRAGMA foreign_key_check').all();
        if (hata.length) throw new Error(`Geçiş ${i + 1} yabancı anahtar hatası bıraktı.`);
        d.exec(`PRAGMA user_version = ${i + 1}`);
        d.exec('COMMIT');
      } catch (e) {
        d.exec('ROLLBACK');
        throw e;
      }
    }
  } finally {
    d.exec('PRAGMA foreign_keys = ON');
  }
}

/** Fonksiyonu tek bir işlem (transaction) içinde çalıştırır. */
export function islem<T>(fn: () => T): T {
  const db = vt();
  db.exec('BEGIN');
  try {
    const sonuc = fn();
    db.exec('COMMIT');
    return sonuc;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

type Param = string | number | null;

export function hepsi<T>(sql: string, ...p: Param[]): T[] {
  // node:sqlite satırları prototipsiz nesnedir; istemci bileşenlerine geçebilmeleri için düz nesneye çevrilir.
  return vt().prepare(sql).all(...p).map((r) => ({ ...r })) as T[];
}

export function bir<T>(sql: string, ...p: Param[]): T | undefined {
  const r = vt().prepare(sql).get(...p);
  return (r ? { ...r } : undefined) as T | undefined;
}

export function calistir(sql: string, ...p: Param[]) {
  const r = vt().prepare(sql).run(...p);
  return { degisen: Number(r.changes), id: Number(r.lastInsertRowid) };
}
