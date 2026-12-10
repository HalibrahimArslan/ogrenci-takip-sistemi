// Demo verisi: geliştirme veritabanına sınıf, öğretmen, öğrenci, veli, yoklama, ders kaydı, duyuru ve bildirim ekler.
// Kullanım:  npm run seed:demo          (DB_PATH ile başka dosya seçilebilir)
// Yalnızca ekler, mevcut kayıtları silmez. İkinci kez çalıştırılırsa hiçbir şey yapmaz.
// Öğretmen hesaplarının şifresi data/demo-giris.txt dosyasına yazılır (git dışında).
// Veliler: gerçek kişileri aramamak için rastgele numara ÜRETİLMEZ. Tüm öğrenciler tek bir "Demo Veli"ye bağlanır;
// numarası DEMO_PHONE ortam değişkeninden alınır (ör. DEMO_PHONE=05XXXXXXXXX npm run seed:demo). Verilmezse veli eklenmez.
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const DATABASE_PATH = process.env.DB_PATH ?? path.join(process.cwd(), 'data', 'ogrenci-takip.db');
if (!existsSync(DATABASE_PATH)) {
  console.error(`Veritabanı bulunamadı: ${DATABASE_PATH}. Önce uygulamayı açıp kurulumu tamamlayın.`);
  process.exit(1);
}
const db = new DatabaseSync(DATABASE_PATH);
db.exec('PRAGMA foreign_keys = ON');

const queryOne = (sql, ...p) => db.prepare(sql).get(...p);
const execute = (sql, ...p) => Number(db.prepare(sql).run(...p).lastInsertRowid);

const period = queryOne("SELECT id, start_date FROM periods WHERE status = 'active'");
const admin = queryOne("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1");
if (!period || !admin) {
  console.error('Aktif dönem veya yönetici yok. Önce uygulamada kurulumu tamamlayın.');
  process.exit(1);
}
if (queryOne("SELECT id FROM users WHERE username = 'demo.zeynep'")) {
  console.log('Demo verisi zaten ekli; bir şey yapılmadı.');
  process.exit(0);
}

// ---------- Yardımcılar ----------

let seed = 20261210;
const random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
/** Same key as src/lib/text.ts searchKey: case-, accent- and spacing-insensitive. */
const searchKey = (text) => text.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
/** Returns the school's id, adding it when no school with the same search key exists. */
const schoolId = (name) =>
  queryOne('SELECT id FROM schools WHERE search_key = ?', searchKey(name))?.id ?? execute('INSERT INTO schools (name, search_key) VALUES (?, ?)', name, searchKey(name));
const OTHER_SCHOOLS = ['Yunus Emre Ortaokulu', 'Cumhuriyet Ortaokulu', 'Işıklar Ortaokulu', 'Atatürk Ortaokulu'];
const pick = (items) => items[Math.floor(random() * items.length)];
const twoDigits = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${twoDigits(d.getMonth() + 1)}-${twoDigits(d.getDate())}`;
const hashPassword = (s) => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(s, salt, 64).toString('hex')}`;
};

/** Algoritmaya uygun T.C. kimlik numarası üretir (ilk 9 hane sıra numarasından). */
function generateNationalId(sequence) {
  const d = String(100000000 + sequence * 7919).slice(0, 9).split('').map(Number);
  if (d[0] === 0) d[0] = 1;
  const oddSum = d[0] + d[2] + d[4] + d[6] + d[8];
  const evenSum = d[1] + d[3] + d[5] + d[7];
  d.push((((oddSum * 7 - evenSum) % 10) + 10) % 10);
  d.push(d.reduce((a, b) => a + b, 0) % 10);
  return d.join('');
}

const DEMO_PHONE = (process.env.DEMO_PHONE ?? '').replace(/\D/g, '');
if (DEMO_PHONE && !/^05\d{9}$/.test(DEMO_PHONE)) {
  console.error('DEMO_PHONE 05XXXXXXXXX biçiminde olmalı.');
  process.exit(1);
}

/** Bugünden geriye doğru hafta içi günler (bugün dahil), en eskiden yeniye. */
function weekdays(count) {
  const days = [];
  const d = new Date();
  while (days.length < count) {
    if (d.getDay() !== 0 && d.getDay() !== 6) days.unshift(iso(d));
    d.setDate(d.getDate() - 1);
  }
  return days;
}

// ---------- Veri ----------

const GIRL_NAMES = ['Zeynep', 'Elif', 'Defne', 'Ecrin', 'Asel', 'Nehir', 'Azra', 'Eylül', 'Duru', 'Mira', 'Ela', 'Yağmur', 'Beren', 'Ada', 'İpek', 'Su'];
const BOY_NAMES = ['Yusuf', 'Eymen', 'Ömer', 'Mustafa', 'Kerem', 'Aras', 'Emir', 'Alparslan', 'Miraç', 'Göktuğ', 'Efe', 'Berat', 'Kuzey', 'Çınar', 'Arda', 'Batuhan'];
const LAST_NAMES = ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Yıldırım', 'Öztürk', 'Aydın', 'Özdemir', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özkan', 'Şimşek', 'Polat', 'Erdoğan', 'Güneş', 'Aksoy'];
const ADDRESSES = ['Bahçelievler Mah. Gül Sok. No: 12', 'Yeşilyurt Mah. Lale Cad. No: 4/3', 'Kültür Mah. Çınar Sok. No: 27', 'Merkez Mah. İstiklal Cad. No: 88/5'];

const CLASSROOMS = [
  { name: '5-A', school: 'Atatürk Ortaokulu', studentCount: 8 },
  { name: '6-A', school: 'Cumhuriyet Ortaokulu', studentCount: 8 },
  { name: '7-A', school: 'Mimar Sinan Ortaokulu', studentCount: 9 },
  { name: '8-A LGS', school: 'Fatih Sultan Mehmet Ortaokulu', studentCount: 10 },
];

const SUBJECTS = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü'];
const TOPICS = {
  Türkçe: ['Paragrafta ana düşünce', 'Fiilimsiler', 'Cümle türleri', 'Yazım kuralları'],
  Matematik: ['Üslü ifadeler', 'Kareköklü ifadeler', 'Oran orantı', 'Veri analizi', 'Cebirsel ifadeler'],
  'Fen Bilimleri': ['Mevsimler ve iklim', 'DNA ve genetik kod', 'Basınç', 'Madde ve endüstri'],
  'Sosyal Bilgiler': ['Bir kahraman doğuyor', 'Milli uyanış', 'Ya istiklal ya ölüm'],
  İngilizce: ['Friendship', 'Teen life', 'In the kitchen', 'On the phone'],
  'Din Kültürü': ['Kader inancı', 'Zekât ve sadaka'],
};

const password = randomBytes(6).toString('base64url');
const TEACHERS = [
  { firstName: 'Zeynep', lastName: 'Aydın', username: 'demo.zeynep' },
  { firstName: 'Murat', lastName: 'Koç', username: 'demo.murat' },
  { firstName: 'Selin', lastName: 'Güneş', username: 'demo.selin' },
];

db.exec('BEGIN');
try {
  // Öğretmenler
  const teacherIds = TEACHERS.map((o) =>
    execute("INSERT INTO users (first_name, last_name, username, password_hash, role) VALUES (?, ?, ?, ?, 'teacher')", o.firstName, o.lastName, o.username, hashPassword(password)),
  );

  // Ders tanımları
  const subjectIds = {};
  for (const subjectName of SUBJECTS) {
    execute('INSERT OR IGNORE INTO subjects (name) VALUES (?)', subjectName);
    subjectIds[subjectName] = queryOne('SELECT id FROM subjects WHERE name = ?', subjectName).id;
  }

  // Sınıflar (mevcut sınıflar korunur; aynı ad varsa o kullanılır)
  const classroomRecords = CLASSROOMS.map((s, i) => {
    const existing = queryOne('SELECT id FROM classes WHERE period_id = ? AND name = ?', period.id, s.name);
    const teacherId = teacherIds[i % teacherIds.length];
    const id = existing?.id ?? execute('INSERT INTO classes (period_id, name, homeroom_teacher_id) VALUES (?, ?, ?)', period.id, s.name, teacherId);
    return { ...s, id, teacherId };
  });

  // Öğrenciler ve veliler
  const startDate = period.start_date;
  let sequence = 1 + (queryOne('SELECT COUNT(*) AS n FROM students').n ?? 0);
  let studentNumber = 100 + sequence;
  const students = [];
  let previousGuardian = null;
  // Tek demo veli (varsa aynı numaralı veli yeniden kullanılır; telefon benzersizdir).
  const demoGuardianId = DEMO_PHONE
    ? queryOne('SELECT id FROM guardians WHERE phone = ?', DEMO_PHONE)?.id ??
      execute("INSERT INTO guardians (first_name, last_name, phone) VALUES ('Demo', 'Veli', ?)", DEMO_PHONE)
    : null;
  if (!demoGuardianId) console.warn('DEMO_PHONE verilmedi: velisiz devam ediliyor.');
  for (const s of classroomRecords) {
    for (let i = 0; i < s.studentCount; i++) {
      const isGirl = random() < 0.5;
      const firstName = isGirl ? pick(GIRL_NAMES) : pick(BOY_NAMES);
      const hasSibling = previousGuardian && students.length === 13; // bir kardeş çifti: aynı veliyi paylaşır
      const lastName = hasSibling ? previousGuardian.lastName : pick(LAST_NAMES);
      const nationalId = generateNationalId(sequence++);
      const id = execute(
        'INSERT INTO students (class_id, student_number, first_name, last_name, national_id, school_id, address, parent_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        s.id, String(studentNumber++), firstName, lastName, nationalId, schoolId(random() < 0.6 ? s.school : pick(OTHER_SCHOOLS)), pick(ADDRESSES), random() < 0.85 ? 'together' : 'separated',
      );
      execute('INSERT INTO enrollments (student_id, class_id, start_date) VALUES (?, ?, ?)', id, s.id, startDate);

      // Birkaç öğrencinin velisi bilerek eksik bırakılır (panelde "Velisi olmayan" görünsün).
      if (demoGuardianId && random() < 0.92) {
        execute('INSERT INTO student_guardians (student_id, guardian_id, relationship) VALUES (?, ?, ?)', id, demoGuardianId, 'mother');
      }
      previousGuardian = { lastName };
      students.push({ id, firstName, lastName, classroom: s });
    }
  }

  // Yoklama: son 15 hafta içi gün. Bugün son sınıfın yoklaması alınmamış bırakılır.
  const days = weekdays(15).filter((g) => g >= startDate);
  const today = days.at(-1);
  const atRiskStudents = new Set([students[3].id, students[20].id]);
  const institutionName = queryOne('SELECT institution_name FROM institution_settings WHERE id = 1')?.institution_name ?? 'Dershane';
  for (const g of days) {
    for (const o of students) {
      if (g === today && o.classroom === classroomRecords.at(-1)) continue;
      const r = random();
      const status = atRiskStudents.has(o.id) ? (r < 0.55 ? 'absent' : r < 0.65 ? 'late' : 'present') : r < 0.88 ? 'present' : r < 0.94 ? 'absent' : r < 0.98 ? 'late' : 'excused';
      execute('INSERT INTO attendance_records (student_id, date, status, recorded_by, recorded_at) VALUES (?, ?, ?, ?, ?)', o.id, g, status, o.classroom.teacherId, `${g} 09:${twoDigits(5 + (o.id % 40))}:00`);

      // Geçmiş devamsızlıkların velisine bildirim gitmiş; bugünkülerin bir kısmı bekliyor.
      if (status === 'absent' && (g !== today || random() < 0.4)) {
        const guardian = queryOne('SELECT v.id, v.phone FROM student_guardians ov JOIN guardians v ON v.id = ov.guardian_id WHERE ov.student_id = ? AND v.receives_sms = 1 LIMIT 1', o.id);
        if (guardian) {
          const [y, a, day] = g.split('-');
          execute(
            `INSERT INTO notifications (sender_id, guardian_id, student_id, phone, message, type, channel, related_date, result, sent_at) VALUES (?, ?, ?, ?, ?, 'absence', 'sms', ?, 'opened', ?)`,
            o.classroom.teacherId, guardian.id, o.id, guardian.phone,
            `Sayın veli, öğrenciniz ${o.firstName} ${o.lastName} ${day}.${a}.${y} tarihinde derse katılmamıştır. ${institutionName}`,
            g, `${g} 09:30:00`,
          );
        }
      }
    }
  }

  // Ders kayıtları: son 6 hafta içi günde her sınıfa 2 ders.
  const subjectNames = Object.keys(TOPICS);
  for (const g of days.slice(-6)) {
    classroomRecords.forEach((s, i) => {
      for (const lessonNumber of [1, 2]) {
        const subject = subjectNames[(i + lessonNumber + days.indexOf(g)) % subjectNames.length];
        const homework = random() < 0.4 ? `${pick(['Test kitabı', 'Kaynak kitap', 'Çalışma föyü'])} sayfa ${10 + Math.floor(random() * 80)}-${95 + Math.floor(random() * 20)}` : null;
        execute(
          'INSERT OR IGNORE INTO lesson_logs (class_id, subject_id, teacher_id, date, lesson_number, topic, notes, homework) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          s.id, subjectIds[subject], s.teacherId, g, lessonNumber, pick(TOPICS[subject]), random() < 0.3 ? 'Konu tekrarı ve soru çözümü yapıldı.' : null, homework,
        );
      }
    });
  }

  // Duyurular
  const createAnnouncement = (title, body, isInstitutionWide, daysAgo, classroomIds = []) => {
    const t = new Date();
    t.setDate(t.getDate() - daysAgo);
    const id = execute(
      'INSERT INTO announcements (author_id, title, body, is_institution_wide, created_at, period_id) VALUES (?, ?, ?, ?, ?, ?)',
      admin.id, title, body, isInstitutionWide ? 1 : 0, `${iso(t)} 14:00:00`, period.id,
    );
    for (const classroomId of classroomIds) execute('INSERT INTO announcement_classes (announcement_id, class_id) VALUES (?, ?)', id, classroomId);
  };
  createAnnouncement('Veli toplantısı', 'Sayın veliler, dönem değerlendirme toplantımız cumartesi saat 11.00’de kurumumuzda yapılacaktır.', true, 9);
  createAnnouncement('LGS deneme sınavı', '8-A LGS öğrencilerimizin deneme sınavı pazar saat 10.00’da başlayacaktır. Kalem ve silgi getirmeyi unutmayın.', false, 4, [classroomRecords[3].id]);
  createAnnouncement('Ders saati değişikliği', 'Perşembe günkü İngilizce dersi 16.30’a alınmıştır.', false, 1, [classroomRecords[0].id, classroomRecords[1].id]);

  db.exec('COMMIT');
} catch (e) {
  db.exec('ROLLBACK');
  throw e;
}

writeFileSync(
  path.join(path.dirname(DATABASE_PATH), 'demo-giris.txt'),
  `Demo öğretmen hesapları (yalnızca geliştirme)\nKullanıcı adları: ${TEACHERS.map((o) => o.username).join(', ')}\nŞifre: ${password}\n`,
);
const count = (t) => queryOne(`SELECT COUNT(*) AS n FROM ${t}`).n;
console.log(
  `Demo verisi eklendi: ${count('classes')} sınıf, ${count('students')} öğrenci, ${count('guardians')} veli, ${count('attendance_records')} yoklama, ` +
    `${count('lesson_logs')} ders kaydı, ${count('announcements')} duyuru, ${count('notifications')} bildirim.`,
);
console.log(`Öğretmen giriş bilgileri: ${path.join(path.dirname(DATABASE_PATH), 'demo-giris.txt')}`);
