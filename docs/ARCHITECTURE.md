# Öğrenci Takip – Tasarım Dokümanı

Bu doküman uygulamanın kapsamını, kararlarını ve veri modelini anlatır. Uygulama önce React Native (Expo)
olarak yazıldı; 10 Aralık 2026'da mobil uygulamadan vazgeçilip **Next.js monolith + SQLite + PWA** olarak
yeniden yazıldı. Buradaki her şey koddaki güncel hâli yansıtır.

## Özet ve kararlar

| Konu | Karar |
| --- | --- |
| Platform | Next.js (App Router, TypeScript) tek proje: arayüz ve sunucu birlikte. Responsive, telefona PWA olarak kurulabilir |
| Kurum | Tek kurum (dershane). Uygulamayı kurum yöneticisi ve öğretmenler kullanır |
| Okul | Öğrencinin gittiği okul; öğrenci kaydında ayrı bir alandır, kurumla karıştırılmaz |
| Veliler | Uygulamayı kullanmaz, yalnızca SMS alır. Bir öğrencinin birden fazla velisi olabilir |
| Veri | Sunucudaki tek SQLite dosyası (Node'un yerleşik `node:sqlite` modülü), `data/ogrenci-takip.db` |
| Veli bildirimi | WhatsApp Business (Meta Cloud API) ile otomatik, onaylı şablonlarla. Ayarlı değilse `sms:` bağlantısıyla telefonun mesaj uygulaması açılır |
| Push bildirim | Yok |
| Arayüz | Sade; tek tema (açık), sistem yazı tipi |

## Roller

Uygulamada iki rol vardır. Veli bir kullanıcı değil, öğrenciye bağlı bir iletişim kaydıdır.
Her kullanıcı kendi telefonundan veya bilgisayarından, kendi kullanıcı adı ve şifresiyle giriş yapar.

| Rol | Ne yapar | Neyi görür |
| --- | --- | --- |
| Kurum yöneticisi | Sınıf, ders, öğretmen, öğrenci ve veli kayıtlarını yönetir; her sınıfın yoklamasını alabilir (son 30 gün); tüm kuruma veya sınıflara duyuru gönderir | Tüm veriler; TC ve adres maskeli, "Göster" ile açılır |
| Öğretmen | Sınıf öğretmeni olduğu sınıfın bugünkü yoklamasını alır, devamsızların velilerine SMS gönderir, ders kaydı (konu, ödev) girer, kendi sınıfına duyuru gönderir | Yalnızca sınıf öğretmeni olduğu sınıflar; TC ve adres görünmez |

## Özellikler

1. **Kurulum ve giriş**
   - İlk açılışta kurum adı ve yönetici hesabı oluşturulur.
   - Kullanıcı adı + şifre (en az 8 karakter, scrypt ile saklanır). Oturum 30 günlük httpOnly çerez. 5 hatalı denemede 5 dakika kilit.
   - Öğretmen hesaplarını yönetici açar ve şifresini belirler/sıfırlar.
2. **Öğrenci ve veli**
   - Öğrenci: öğrenci no, ad, soyad, TC kimlik no (11 hane, algoritma kontrolü, benzersiz), gittiği okul,
     sınıf, adres, anne-baba durumu (Birlikte, Ayrı / Boşanmış, Anne vefat, Baba vefat, İkisi de vefat).
   - Veli: ad, soyad, cep telefonu (05XX XXX XX XX), yakınlık (Anne, Baba, Vasi, Diğer), "SMS alsın".
   - Aynı telefon başka veliye kayıtlıysa o veli öğrenciye bağlanır (kardeşler).
   - Öğrenci silinmez, pasife alınır; listelerden ve yoklamadan çıkar.
3. **Günlük yoklama**
   - Durumlar: **G** geldi, **Y** gelmedi, **GK** geç kaldı, **İ** izinli. Varsayılan G. Öğrenci başına günde bir kayıt.
   - Kaydedince "Gelmedi" olan varsa doğrudan veli bildirimi ekranı açılır.
4. **Ders takibi**
   - Tarih, sınıf, ders, ders saati (1–8), işlenen konu (zorunlu), açıklama, ödev.
   - Aynı sınıfın aynı ders saatine ikinci kayıt girilemez. Ödev girilirse velilere SMS önerilir.
   - Ders programı tablosu yoktur (sade tutmak için).
5. **Duyurular**
   - Başlık (yalnızca uygulamada), mesaj (SMS metni), hedef: tüm kurum (yönetici) veya sınıflar.
   - Gönderim öncesi alıcı sayısı gösterilir ve onay istenir.

## Veli bildirimi nasıl çalışır

- **WhatsApp ayarlıysa:** "WhatsApp ile gönder" tek tuşla seçili velilere onaylı şablon mesajı gönderir.
  Bilgiler yöneticinin Kurum → WhatsApp ayarları (`/admin/whatsapp`) ekranından girilir.
  Kurulum ve şablonlar: [WHATSAPP.md](WHATSAPP.md). Meta mesaj başına ücret alır.
- **Ayarlı değilse:** Telefonda her öğrenci (veya duyuruda 15 kişilik parti) için mesaj uygulaması alıcılar
  ve metin dolu açılır, Gönder'e kullanıcı basar. Web uygulaması kendi başına SMS gönderemez; bu yüzden
  ekran telefondan kullanılmalıdır. Teslimat doğrulanamaz, uygulama "SMS açıldı" kaydı tutar.
- Tüm gönderimler `notifications` tablosuna kanal (whatsapp / sms) ve sonuçla kaydedilir.

Devamsızlık metni:
`Sayın veli, öğrenciniz {ad_soyad} {tarih} tarihinde kurumumuza gelmemiştir. {kurum_adi}`

## Veri modeli (SQLite)

Kod, dosya, veritabanı ve URL adları İngilizcedir. Kullanıcıya görünen metinler Türkçe kalır. Şema sürümü `PRAGMA user_version` ile tutulur; geçişler `src/lib/db.ts` içindeki `MIGRATIONS` listesindedir. Eski kurulumdaki veriler göç sırasında korunur.

| Table | Columns | Not |
| --- | --- | --- |
| institution_settings | institution_name | Tek satır |
| whatsapp_settings | access_token, phone_number_id, business_account_id, api_version, template_language, absence_template, announcement_template, homework_template, updated_by, updated_at | En fazla tek satır; yönetici `/admin/whatsapp` ekranından girer. Satır yoksa WhatsApp ayarlı değildir. Anahtar istemciye gönderilmez |
| users | first_name, last_name, username, phone, password_hash, role (`admin` / `teacher`), is_active | Şifre scrypt + tuz |
| sessions | token, user_id, expires_at | `session` çerezindeki oturum |
| students | class_id, student_number, first_name, last_name, national_id, school_id, address, parent_status, is_active | `school_id` öğrencinin gittiği okul (schools) |
| schools | name, search_key (benzersiz) | Öğrencilerin gittiği okullar. `search_key` büyük/küçük harf, Türkçe karakter ve boşluk farkını yok sayar (`src/lib/text.ts` searchKey); aynı okul iki kez eklenmez |
| guardians | first_name, last_name, phone, receives_sms | |
| student_guardians | student_id, guardian_id, relationship | Çoka-çok |
| subjects | name | Ders listesi |
| lesson_logs | class_id, subject_id, teacher_id, date, lesson_number, topic, notes, homework | (class_id, date, lesson_number) benzersiz |
| attendance_records | student_id, date, status (`present` / `absent` / `late` / `excused`), recorded_by, recorded_at | (student_id, date) benzersiz |
| announcements | author_id, title, body, is_institution_wide, created_at, period_id | |
| announcement_classes | announcement_id, class_id | |
| notifications | sender_id, guardian_id, student_id, announcement_id, phone, message, type, channel, related_date, result, error, sent_at | Her gönderim veya açılan SMS |
| periods | name, start_date, end_date, status (`active` / `archived`), created_at | Aynı anda tek aktif dönem vardır |
| classes | period_id, name, homeroom_teacher_id, copied_from_id | Sınıf bir döneme aittir; adı dönem içinde benzersizdir |
| enrollments | student_id, class_id, start_date, end_date, leave_reason | Öğrencinin dönem sınıfı ve geçmiş sınıf kayıtları |

**Dönem**, sınıfları, yoklamaları, ders kayıtlarını ve duyuruları kapsayan çalışma aralığıdır. Günlük ekranlar aktif dönemin sınıflarını kullanır.

**Arşiv**, tamamlanmış dönemin salt okunur görünümüdür. Arşivde sınıf, yoklama, ders kaydı veya duyuru değiştirilemez.

**Sınıf kaydı**, öğrencinin belirli dönemde hangi sınıfta bulunduğunu ve kaydın ne zaman başladığını/bittiğini gösterir. Öğrenci ve veli bilgileri dönemden bağımsızdır; `enrollments` dönemler arasındaki sınıf geçmişini korur. Hızlı erişim için öğrencinin güncel sınıfı ayrıca `students.class_id` alanında tutulur.

## KVKK

TC kimlik no, adres ve aile durumu kişisel veridir. Yalnızca yönetici görür; listelerde maskelenir
(TC: `123******01`, adres: yalnızca ilçe / il). Veriler sunucudaki SQLite dosyasındadır: sunucuya erişim
sınırlanmalı, dosyanın düzenli yedeği alınmalı, uygulama HTTPS ile yayınlanmalı ve velilerden açık rıza
alınmalıdır. WhatsApp kullanılıyorsa veli telefonları ve mesaj metinleri Meta'ya iletilir.

## Sonraki adımlar (kapsam dışı)

Not / sınav takibi, ders programı, raporlar ve Excel dışa/içe aktarım, otomatik yedekleme, WhatsApp iletim
durumu için webhook.
