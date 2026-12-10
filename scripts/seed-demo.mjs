// Demo verisi: geliştirme veritabanına sınıf, öğretmen, öğrenci, veli, yoklama, ders kaydı, duyuru ve bildirim ekler.
// Kullanım:  npm run seed:demo          (DB_PATH ile başka dosya seçilebilir)
// Yalnızca ekler, mevcut kayıtları silmez. İkinci kez çalıştırılırsa hiçbir şey yapmaz.
// Öğretmen hesaplarının şifresi data/demo-giris.txt dosyasına yazılır (git dışında).
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const DOSYA = process.env.DB_PATH ?? path.join(process.cwd(), 'data', 'ogrenci-takip.db');
if (!existsSync(DOSYA)) {
  console.error(`Veritabanı bulunamadı: ${DOSYA}. Önce uygulamayı açıp kurulumu tamamlayın.`);
  process.exit(1);
}
const db = new DatabaseSync(DOSYA);
db.exec('PRAGMA foreign_keys = ON');

const bir = (sql, ...p) => db.prepare(sql).get(...p);
const calistir = (sql, ...p) => Number(db.prepare(sql).run(...p).lastInsertRowid);

const donem = bir("SELECT id, baslangic FROM donemler WHERE durum = 'aktif'");
const yonetici = bir("SELECT id FROM kullanicilar WHERE rol = 'yonetici' ORDER BY id LIMIT 1");
if (!donem || !yonetici) {
  console.error('Aktif dönem veya yönetici yok. Önce uygulamada kurulumu tamamlayın.');
  process.exit(1);
}
if (bir("SELECT id FROM kullanicilar WHERE kullanici_adi = 'demo.zeynep'")) {
  console.log('Demo verisi zaten ekli; bir şey yapılmadı.');
  process.exit(0);
}

// ---------- Yardımcılar ----------

let tohum = 20261210;
const rastgele = () => ((tohum = (tohum * 1103515245 + 12345) % 2147483648) / 2147483648);
const sec = (dizi) => dizi[Math.floor(rastgele() * dizi.length)];
const iki = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
const sifreHash = (s) => {
  const tuz = randomBytes(16).toString('hex');
  return `${tuz}:${scryptSync(s, tuz, 64).toString('hex')}`;
};

/** Algoritmaya uygun T.C. kimlik numarası üretir (ilk 9 hane sıra numarasından). */
function tcUret(sira) {
  const d = String(100000000 + sira * 7919).slice(0, 9).split('').map(Number);
  if (d[0] === 0) d[0] = 1;
  const tek = d[0] + d[2] + d[4] + d[6] + d[8];
  const cift = d[1] + d[3] + d[5] + d[7];
  d.push((((tek * 7 - cift) % 10) + 10) % 10);
  d.push(d.reduce((a, b) => a + b, 0) % 10);
  return d.join('');
}

let telefonSira = 0;
const telefon = () => `05${sec(['32', '33', '35', '42', '44', '53', '54', '55'])}${String(1000000 + telefonSira++ * 7331).slice(-7)}`;

/** Bugünden geriye doğru hafta içi günler (bugün dahil), en eskiden yeniye. */
function haftaIci(gunSayisi) {
  const gunler = [];
  const d = new Date();
  while (gunler.length < gunSayisi) {
    if (d.getDay() !== 0 && d.getDay() !== 6) gunler.unshift(iso(d));
    d.setDate(d.getDate() - 1);
  }
  return gunler;
}

// ---------- Veri ----------

const KIZ = ['Zeynep', 'Elif', 'Defne', 'Ecrin', 'Asel', 'Nehir', 'Azra', 'Eylül', 'Duru', 'Mira', 'Ela', 'Yağmur', 'Beren', 'Ada', 'İpek', 'Su'];
const ERKEK = ['Yusuf', 'Eymen', 'Ömer', 'Mustafa', 'Kerem', 'Aras', 'Emir', 'Alparslan', 'Miraç', 'Göktuğ', 'Efe', 'Berat', 'Kuzey', 'Çınar', 'Arda', 'Batuhan'];
const SOYAD = ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Yıldırım', 'Öztürk', 'Aydın', 'Özdemir', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özkan', 'Şimşek', 'Polat', 'Erdoğan', 'Güneş', 'Aksoy'];
const ANNE = ['Ayşe', 'Fatma', 'Emine', 'Hatice', 'Zehra', 'Merve', 'Esra', 'Büşra', 'Sevgi', 'Derya', 'Gülsüm', 'Özlem'];
const BABA = ['Mehmet', 'Ahmet', 'Ali', 'Hüseyin', 'Hasan', 'İbrahim', 'Murat', 'Osman', 'Serkan', 'Emre', 'Kadir', 'Burak'];
const ADRESLER = ['Bahçelievler Mah. Gül Sok. No: 12', 'Yeşilyurt Mah. Lale Cad. No: 4/3', 'Kültür Mah. Çınar Sok. No: 27', 'Merkez Mah. İstiklal Cad. No: 88/5'];

const SINIFLAR = [
  { ad: '5-A', okul: 'Atatürk Ortaokulu', sayi: 8 },
  { ad: '6-A', okul: 'Cumhuriyet Ortaokulu', sayi: 8 },
  { ad: '7-A', okul: 'Mimar Sinan Ortaokulu', sayi: 9 },
  { ad: '8-A LGS', okul: 'Fatih Sultan Mehmet Ortaokulu', sayi: 10 },
];

const DERSLER = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü'];
const KONULAR = {
  Türkçe: ['Paragrafta ana düşünce', 'Fiilimsiler', 'Cümle türleri', 'Yazım kuralları'],
  Matematik: ['Üslü ifadeler', 'Kareköklü ifadeler', 'Oran orantı', 'Veri analizi', 'Cebirsel ifadeler'],
  'Fen Bilimleri': ['Mevsimler ve iklim', 'DNA ve genetik kod', 'Basınç', 'Madde ve endüstri'],
  'Sosyal Bilgiler': ['Bir kahraman doğuyor', 'Milli uyanış', 'Ya istiklal ya ölüm'],
  İngilizce: ['Friendship', 'Teen life', 'In the kitchen', 'On the phone'],
  'Din Kültürü': ['Kader inancı', 'Zekât ve sadaka'],
};

const sifre = randomBytes(6).toString('base64url');
const OGRETMENLER = [
  { ad: 'Zeynep', soyad: 'Aydın', kadi: 'demo.zeynep' },
  { ad: 'Murat', soyad: 'Koç', kadi: 'demo.murat' },
  { ad: 'Selin', soyad: 'Güneş', kadi: 'demo.selin' },
];

db.exec('BEGIN');
try {
  // Öğretmenler
  const ogretmenIdleri = OGRETMENLER.map((o) =>
    calistir("INSERT INTO kullanicilar (ad, soyad, kullanici_adi, sifre_hash, rol) VALUES (?, ?, ?, ?, 'ogretmen')", o.ad, o.soyad, o.kadi, sifreHash(sifre)),
  );

  // Ders tanımları
  const dersId = {};
  for (const ad of DERSLER) {
    calistir('INSERT OR IGNORE INTO dersler (ad) VALUES (?)', ad);
    dersId[ad] = bir('SELECT id FROM dersler WHERE ad = ?', ad).id;
  }

  // Sınıflar (mevcut sınıflar korunur; aynı ad varsa o kullanılır)
  const siniflar = SINIFLAR.map((s, i) => {
    const varolan = bir('SELECT id FROM siniflar WHERE donem_id = ? AND ad = ?', donem.id, s.ad);
    const ogretmen = ogretmenIdleri[i % ogretmenIdleri.length];
    const id = varolan?.id ?? calistir('INSERT INTO siniflar (donem_id, ad, sinif_ogretmeni_id) VALUES (?, ?, ?)', donem.id, s.ad, ogretmen);
    return { ...s, id, ogretmen };
  });

  // Öğrenciler ve veliler
  const baslangic = donem.baslangic;
  let sira = 1 + (bir('SELECT COUNT(*) AS n FROM ogrenciler').n ?? 0);
  let no = 100 + sira;
  const ogrenciler = [];
  let oncekiVeli = null;
  for (const s of siniflar) {
    for (let i = 0; i < s.sayi; i++) {
      const kiz = rastgele() < 0.5;
      const ad = kiz ? sec(KIZ) : sec(ERKEK);
      const kardes = oncekiVeli && ogrenciler.length === 13; // bir kardeş çifti: aynı veliyi paylaşır
      const soyad = kardes ? oncekiVeli.soyad : sec(SOYAD);
      const tc = tcUret(sira++);
      const id = calistir(
        'INSERT INTO ogrenciler (sinif_id, okul_no, ad, soyad, tc, okul, adres, anne_baba_durumu) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        s.id, String(no++), ad, soyad, tc, s.okul, sec(ADRESLER), rastgele() < 0.85 ? 'Birlikte' : 'Ayrı / Boşanmış',
      );
      calistir('INSERT INTO sinif_kayitlari (ogrenci_id, sinif_id, baslangic) VALUES (?, ?, ?)', id, s.id, baslangic);

      if (kardes) {
        calistir('INSERT INTO ogrenci_veli (ogrenci_id, veli_id, yakinlik) VALUES (?, ?, ?)', id, oncekiVeli.id, 'Anne');
      } else if (rastgele() < 0.92) {
        // Birkaç öğrencinin velisi bilerek eksik bırakılır (panelde "Velisi olmayan" görünsün).
        const anne = calistir('INSERT INTO veliler (ad, soyad, telefon) VALUES (?, ?, ?)', sec(ANNE), soyad, telefon());
        calistir('INSERT INTO ogrenci_veli (ogrenci_id, veli_id, yakinlik) VALUES (?, ?, ?)', id, anne, 'Anne');
        if (rastgele() < 0.5) {
          const baba = calistir('INSERT INTO veliler (ad, soyad, telefon, sms_alsin) VALUES (?, ?, ?, ?)', sec(BABA), soyad, telefon(), rastgele() < 0.7 ? 1 : 0);
          calistir('INSERT INTO ogrenci_veli (ogrenci_id, veli_id, yakinlik) VALUES (?, ?, ?)', id, baba, 'Baba');
        }
        oncekiVeli = { id: anne, soyad };
      }
      ogrenciler.push({ id, ad, soyad, sinif: s });
    }
  }

  // Yoklama: son 15 hafta içi gün. Bugün son sınıfın yoklaması alınmamış bırakılır.
  const gunler = haftaIci(15).filter((g) => g >= baslangic);
  const bugun = gunler.at(-1);
  const riskli = new Set([ogrenciler[3].id, ogrenciler[20].id]);
  const kurum = bir('SELECT kurum_adi FROM kurum_ayarlari WHERE id = 1')?.kurum_adi ?? 'Dershane';
  for (const g of gunler) {
    for (const o of ogrenciler) {
      if (g === bugun && o.sinif === siniflar.at(-1)) continue;
      const r = rastgele();
      const durum = riskli.has(o.id) ? (r < 0.55 ? 'Y' : r < 0.65 ? 'GK' : 'G') : r < 0.88 ? 'G' : r < 0.94 ? 'Y' : r < 0.98 ? 'GK' : 'I';
      calistir('INSERT INTO yoklamalar (ogrenci_id, tarih, durum, alan_kullanici_id, kayit_zamani) VALUES (?, ?, ?, ?, ?)', o.id, g, durum, o.sinif.ogretmen, `${g} 09:${iki(5 + (o.id % 40))}:00`);

      // Geçmiş devamsızlıkların velisine bildirim gitmiş; bugünkülerin bir kısmı bekliyor.
      if (durum === 'Y' && (g !== bugun || rastgele() < 0.4)) {
        const veli = bir('SELECT v.id, v.telefon FROM ogrenci_veli ov JOIN veliler v ON v.id = ov.veli_id WHERE ov.ogrenci_id = ? AND v.sms_alsin = 1 LIMIT 1', o.id);
        if (veli) {
          const [y, a, gun] = g.split('-');
          calistir(
            `INSERT INTO bildirimler (gonderen_id, veli_id, ogrenci_id, telefon, metin, tur, kanal, ilgili_tarih, sonuc, tarih) VALUES (?, ?, ?, ?, ?, 'devamsizlik', 'sms', ?, 'acildi', ?)`,
            o.sinif.ogretmen, veli.id, o.id, veli.telefon,
            `Sayın veli, öğrenciniz ${o.ad} ${o.soyad} ${gun}.${a}.${y} tarihinde derse katılmamıştır. ${kurum}`,
            g, `${g} 09:30:00`,
          );
        }
      }
    }
  }

  // Ders kayıtları: son 6 hafta içi günde her sınıfa 2 ders.
  const dersSirasi = Object.keys(KONULAR);
  for (const g of gunler.slice(-6)) {
    siniflar.forEach((s, i) => {
      for (const saat of [1, 2]) {
        const ders = dersSirasi[(i + saat + gunler.indexOf(g)) % dersSirasi.length];
        const odev = rastgele() < 0.4 ? `${sec(['Test kitabı', 'Kaynak kitap', 'Çalışma föyü'])} sayfa ${10 + Math.floor(rastgele() * 80)}-${95 + Math.floor(rastgele() * 20)}` : null;
        calistir(
          'INSERT OR IGNORE INTO ders_kayitlari (sinif_id, ders_id, ogretmen_id, tarih, ders_saati, konu, aciklama, odev) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          s.id, dersId[ders], s.ogretmen, g, saat, sec(KONULAR[ders]), rastgele() < 0.3 ? 'Konu tekrarı ve soru çözümü yapıldı.' : null, odev,
        );
      }
    });
  }

  // Duyurular
  const duyuru = (baslik, icerik, tumKurum, gunOnce, sinifIdleri = []) => {
    const t = new Date();
    t.setDate(t.getDate() - gunOnce);
    const id = calistir(
      'INSERT INTO duyurular (yazar_id, baslik, icerik, tum_kurum, olusturma, donem_id) VALUES (?, ?, ?, ?, ?, ?)',
      yonetici.id, baslik, icerik, tumKurum ? 1 : 0, `${iso(t)} 14:00:00`, donem.id,
    );
    for (const sid of sinifIdleri) calistir('INSERT INTO duyuru_siniflari (duyuru_id, sinif_id) VALUES (?, ?)', id, sid);
  };
  duyuru('Veli toplantısı', 'Sayın veliler, dönem değerlendirme toplantımız cumartesi saat 11.00’de kurumumuzda yapılacaktır.', true, 9);
  duyuru('LGS deneme sınavı', '8-A LGS öğrencilerimizin deneme sınavı pazar saat 10.00’da başlayacaktır. Kalem ve silgi getirmeyi unutmayın.', false, 4, [siniflar[3].id]);
  duyuru('Ders saati değişikliği', 'Perşembe günkü İngilizce dersi 16.30’a alınmıştır.', false, 1, [siniflar[0].id, siniflar[1].id]);

  db.exec('COMMIT');
} catch (e) {
  db.exec('ROLLBACK');
  throw e;
}

writeFileSync(
  path.join(path.dirname(DOSYA), 'demo-giris.txt'),
  `Demo öğretmen hesapları (yalnızca geliştirme)\nKullanıcı adları: ${OGRETMENLER.map((o) => o.kadi).join(', ')}\nŞifre: ${sifre}\n`,
);
const say = (t) => bir(`SELECT COUNT(*) AS n FROM ${t}`).n;
console.log(
  `Demo verisi eklendi: ${say('siniflar')} sınıf, ${say('ogrenciler')} öğrenci, ${say('veliler')} veli, ${say('yoklamalar')} yoklama, ` +
    `${say('ders_kayitlari')} ders kaydı, ${say('duyurular')} duyuru, ${say('bildirimler')} bildirim.`,
);
console.log(`Öğretmen giriş bilgileri: ${path.join(path.dirname(DOSYA), 'demo-giris.txt')}`);
