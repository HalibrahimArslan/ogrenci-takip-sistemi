import 'server-only';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/**
 * Tek SQLite dosyası (Node'un yerleşik node:sqlite modülü; ek paket gerekmez).
 * Yol DB_PATH ile değiştirilebilir; varsayılan ./data/ogrenci-takip.db
 */
const DATABASE_PATH = process.env.DB_PATH ?? path.join(process.cwd(), 'data', 'ogrenci-takip.db');

type Global = typeof globalThis & { __db?: DatabaseSync };

function createDatabase(): DatabaseSync {
  mkdirSync(path.dirname(DATABASE_PATH), { recursive: true });
  const db = new DatabaseSync(DATABASE_PATH);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  applyMigrations(db);
  return db;
}

/** Bağlantı ilk kullanımda açılır (derleme sırasında değil). Geliştirmede yeniden yüklemede tekrar açılmaz. */
function getDatabase(): DatabaseSync {
  const g = globalThis as Global;
  return (g.__db ??= createDatabase());
}

/** Şema sürümleri. Yeni değişiklik = listenin sonuna yeni bir adım. */
/**
 * SQL version of `searchKey` in text.ts (case-, accent- and spacing-insensitive), for use inside migrations.
 * SQLite's lower() only knows ASCII, so Turkish letters are mapped first.
 */
function sqlSearchKey(column: string): string {
  const pairs: [string, string][] = [
    ['İ', 'i'], ['I', 'i'], ['ı', 'i'], ['Ç', 'c'], ['ç', 'c'], ['Ğ', 'g'], ['ğ', 'g'], ['Ö', 'o'], ['ö', 'o'],
    ['Ş', 's'], ['ş', 's'], ['Ü', 'u'], ['ü', 'u'], ['Â', 'a'], ['â', 'a'], ['Î', 'i'], ['î', 'i'], ['Û', 'u'], ['û', 'u'],
    ['  ', ' '], ['  ', ' '], ['  ', ' '],
  ];
  return `trim(lower(${pairs.reduce((sql, [from, to]) => `replace(${sql}, '${from}', '${to}')`, `trim(${column})`)}))`;
}

const MIGRATIONS: string[] = [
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
  `
  CREATE TABLE institution_settings (id INTEGER PRIMARY KEY CHECK (id = 1), institution_name TEXT NOT NULL);
  CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, first_name TEXT NOT NULL, last_name TEXT NOT NULL, username TEXT NOT NULL UNIQUE, phone TEXT, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('admin','teacher')), is_active INTEGER NOT NULL DEFAULT 1);
  CREATE TABLE sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL);
  CREATE TABLE periods (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, start_date TEXT NOT NULL, end_date TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('active','archived')), created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')));
  CREATE UNIQUE INDEX ix_one_active_period ON periods(status) WHERE status = 'active';
  CREATE TABLE classes (id INTEGER PRIMARY KEY AUTOINCREMENT, period_id INTEGER NOT NULL REFERENCES periods(id), name TEXT NOT NULL, homeroom_teacher_id INTEGER REFERENCES users(id) ON DELETE SET NULL, copied_from_id INTEGER, UNIQUE (period_id, name));
  CREATE INDEX ix_classes_period ON classes(period_id);
  CREATE TABLE students (id INTEGER PRIMARY KEY AUTOINCREMENT, class_id INTEGER NOT NULL REFERENCES classes(id), student_number TEXT NOT NULL, first_name TEXT NOT NULL, last_name TEXT NOT NULL, national_id TEXT NOT NULL UNIQUE, school TEXT NOT NULL, address TEXT NOT NULL, parent_status TEXT NOT NULL, is_active INTEGER NOT NULL DEFAULT 1);
  CREATE INDEX ix_students_class ON students(class_id);
  CREATE TABLE guardians (id INTEGER PRIMARY KEY AUTOINCREMENT, first_name TEXT NOT NULL, last_name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, receives_sms INTEGER NOT NULL DEFAULT 1);
  CREATE TABLE student_guardians (student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, guardian_id INTEGER NOT NULL REFERENCES guardians(id) ON DELETE CASCADE, relationship TEXT NOT NULL, PRIMARY KEY (student_id, guardian_id));
  CREATE TABLE subjects (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE);
  CREATE TABLE lesson_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, class_id INTEGER NOT NULL REFERENCES classes(id), subject_id INTEGER NOT NULL REFERENCES subjects(id), teacher_id INTEGER NOT NULL REFERENCES users(id), date TEXT NOT NULL, lesson_number INTEGER NOT NULL, topic TEXT NOT NULL, notes TEXT, homework TEXT, UNIQUE (class_id, date, lesson_number));
  CREATE TABLE attendance_records (id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, date TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('present','absent','late','excused')), recorded_by INTEGER REFERENCES users(id), recorded_at TEXT NOT NULL DEFAULT (datetime('now','localtime')), UNIQUE (student_id, date));
  CREATE INDEX ix_attendance_date ON attendance_records(date);
  CREATE TABLE announcements (id INTEGER PRIMARY KEY AUTOINCREMENT, author_id INTEGER REFERENCES users(id), title TEXT NOT NULL, body TEXT NOT NULL, is_institution_wide INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')), period_id INTEGER REFERENCES periods(id));
  CREATE TABLE announcement_classes (announcement_id INTEGER NOT NULL REFERENCES announcements(id) ON DELETE CASCADE, class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE, PRIMARY KEY (announcement_id, class_id));
  CREATE TABLE notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, sender_id INTEGER REFERENCES users(id), guardian_id INTEGER REFERENCES guardians(id) ON DELETE SET NULL, student_id INTEGER REFERENCES students(id) ON DELETE SET NULL, announcement_id INTEGER REFERENCES announcements(id) ON DELETE SET NULL, phone TEXT NOT NULL, message TEXT NOT NULL, type TEXT NOT NULL CHECK (type IN ('absence','announcement','homework')), channel TEXT NOT NULL CHECK (channel IN ('whatsapp','sms')), related_date TEXT, result TEXT NOT NULL, error TEXT, sent_at TEXT NOT NULL DEFAULT (datetime('now','localtime')));
  CREATE TABLE enrollments (student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE, start_date TEXT NOT NULL DEFAULT (date('now','localtime')), end_date TEXT, leave_reason TEXT CHECK (leave_reason IN ('transferred','left','class_changed')), PRIMARY KEY (student_id, class_id));

  INSERT INTO institution_settings SELECT id, kurum_adi FROM kurum_ayarlari;
  INSERT INTO users SELECT id, ad, soyad, kullanici_adi, telefon, sifre_hash, CASE rol WHEN 'yonetici' THEN 'admin' WHEN 'ogretmen' THEN 'teacher' ELSE rol END, aktif FROM kullanicilar;
  INSERT INTO sessions SELECT token, kullanici_id, bitis FROM oturumlar;
  INSERT INTO periods SELECT id, ad, baslangic, bitis, CASE durum WHEN 'aktif' THEN 'active' WHEN 'arsiv' THEN 'archived' ELSE durum END, olusturma FROM donemler;
  INSERT INTO classes SELECT id, donem_id, ad, sinif_ogretmeni_id, kopya_kaynagi_id FROM siniflar;
  INSERT INTO students SELECT id, sinif_id, okul_no, ad, soyad, tc, okul, adres, CASE anne_baba_durumu WHEN 'Birlikte' THEN 'together' WHEN 'Ayrı / Boşanmış' THEN 'separated' WHEN 'Anne vefat' THEN 'mother_deceased' WHEN 'Baba vefat' THEN 'father_deceased' WHEN 'İkisi de vefat' THEN 'both_deceased' ELSE anne_baba_durumu END, aktif FROM ogrenciler;
  INSERT INTO guardians SELECT id, ad, soyad, telefon, sms_alsin FROM veliler;
  INSERT INTO student_guardians SELECT ogrenci_id, veli_id, CASE yakinlik WHEN 'Anne' THEN 'mother' WHEN 'Baba' THEN 'father' WHEN 'Vasi' THEN 'legal_guardian' WHEN 'Diğer' THEN 'other' ELSE yakinlik END FROM ogrenci_veli;
  INSERT INTO subjects SELECT id, ad FROM dersler;
  INSERT INTO lesson_logs SELECT id, sinif_id, ders_id, ogretmen_id, tarih, ders_saati, konu, aciklama, odev FROM ders_kayitlari;
  INSERT INTO attendance_records SELECT id, ogrenci_id, tarih, CASE durum WHEN 'G' THEN 'present' WHEN 'Y' THEN 'absent' WHEN 'GK' THEN 'late' WHEN 'I' THEN 'excused' ELSE durum END, alan_kullanici_id, kayit_zamani FROM yoklamalar;
  INSERT INTO announcements SELECT id, yazar_id, baslik, icerik, tum_kurum, olusturma, donem_id FROM duyurular;
  INSERT INTO announcement_classes SELECT duyuru_id, sinif_id FROM duyuru_siniflari;
  INSERT INTO notifications SELECT id, gonderen_id, veli_id, ogrenci_id, duyuru_id, telefon, metin, CASE tur WHEN 'devamsizlik' THEN 'absence' WHEN 'duyuru' THEN 'announcement' WHEN 'odev' THEN 'homework' ELSE tur END, kanal, ilgili_tarih, CASE sonuc WHEN 'gonderildi' THEN 'sent' WHEN 'acildi' THEN 'opened' WHEN 'hata' THEN 'failed' WHEN 'bekliyor' THEN 'pending' WHEN 'basarisiz' THEN 'failed' ELSE sonuc END, hata, tarih FROM bildirimler;
  INSERT INTO enrollments SELECT ogrenci_id, sinif_id, baslangic, bitis, CASE ayrilma_nedeni WHEN 'aktarildi' THEN 'transferred' WHEN 'ayrildi' THEN 'left' WHEN 'sinif_degisti' THEN 'class_changed' ELSE ayrilma_nedeni END FROM sinif_kayitlari;

  DROP TABLE duyuru_siniflari; DROP TABLE bildirimler; DROP TABLE duyurular; DROP TABLE yoklamalar; DROP TABLE ders_kayitlari; DROP TABLE ogrenci_veli; DROP TABLE sinif_kayitlari; DROP TABLE ogrenciler; DROP TABLE veliler; DROP TABLE dersler; DROP TABLE siniflar; DROP TABLE donemler; DROP TABLE oturumlar; DROP TABLE kullanicilar; DROP TABLE kurum_ayarlari;
  `,
  // 4: Schools become their own table; students point to it. Existing names are merged by search key.
  `
  CREATE TABLE schools (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    search_key TEXT NOT NULL UNIQUE
  );
  -- Each school keeps its most common spelling (ties: the earliest student's), with inner spaces collapsed.
  INSERT INTO schools (name, search_key)
    SELECT replace(replace(replace(spelling, '  ', ' '), '  ', ' '), '  ', ' '), search_key
    FROM (
      SELECT trim(school) AS spelling, ${sqlSearchKey('school')} AS search_key,
        ROW_NUMBER() OVER (PARTITION BY ${sqlSearchKey('school')} ORDER BY COUNT(*) DESC, MIN(id)) AS rank
      FROM students WHERE trim(school) != '' GROUP BY trim(school)
    )
    WHERE rank = 1
    ORDER BY search_key;
  ALTER TABLE students ADD COLUMN school_id INTEGER REFERENCES schools(id);
  UPDATE students SET school_id = (SELECT id FROM schools WHERE search_key = ${sqlSearchKey('students.school')});
  ALTER TABLE students DROP COLUMN school;
  CREATE INDEX idx_students_school ON students(school_id);
  `,
  // 5: WhatsApp Cloud API settings, entered by the admin on /admin/whatsapp (previously .env.local). One row at most;
  // no row = WhatsApp not configured (parents are notified through the sms: link).
  `
  CREATE TABLE whatsapp_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    access_token TEXT NOT NULL,
    phone_number_id TEXT NOT NULL,
    business_account_id TEXT,
    api_version TEXT NOT NULL DEFAULT 'v27.0',
    template_language TEXT NOT NULL DEFAULT 'tr',
    absence_template TEXT NOT NULL DEFAULT 'devamsizlik_bildirimi',
    announcement_template TEXT NOT NULL DEFAULT 'kurum_duyurusu',
    homework_template TEXT NOT NULL DEFAULT 'odev_bildirimi',
    updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );
  `,
];

function applyMigrations(d: DatabaseSync) {
  const { user_version: version } = d.prepare('PRAGMA user_version').get() as { user_version: number };
  if (version >= MIGRATIONS.length) return;
  // Tablo yeniden kurulurken (DROP + RENAME) yabancı anahtar denetimi geçici olarak kapatılır.
  d.exec('PRAGMA foreign_keys = OFF');
  try {
    for (let i = version; i < MIGRATIONS.length; i++) {
      d.exec('BEGIN');
      try {
        d.exec(MIGRATIONS[i]);
        const fkErrors = d.prepare('PRAGMA foreign_key_check').all();
        if (fkErrors.length) throw new Error(`Geçiş ${i + 1} yabancı anahtar hatası bıraktı.`);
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
export function withTransaction<T>(fn: () => T): T {
  const db = getDatabase();
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

type Param = string | number | null;

/**
 * snake_case columns → camelCase keys. `class` is reserved in TypeScript, so `class_*` columns become `classroom*`
 * (class_id → classroomId), matching the Classroom type and docs/GLOSSARY.md.
 */
function camelize(row: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key.replace(/^class_/, 'classroom_').replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase()),
      value,
    ]),
  );
}

export function queryAll<T>(sql: string, ...p: Param[]): T[] {
  // node:sqlite satırları prototipsiz nesnedir; istemci bileşenlerine geçebilmeleri için düz nesneye çevrilir.
  return getDatabase().prepare(sql).all(...p).map((r) => camelize({ ...r })) as T[];
}

export function queryOne<T>(sql: string, ...p: Param[]): T | undefined {
  const r = getDatabase().prepare(sql).get(...p);
  return (r ? camelize({ ...r }) : undefined) as T | undefined;
}

export function execute(sql: string, ...p: Param[]) {
  const r = getDatabase().prepare(sql).run(...p);
  return { changes: Number(r.changes), id: Number(r.lastInsertRowid) };
}
