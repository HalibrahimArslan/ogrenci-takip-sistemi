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
  Kurulum ve şablonlar: [WHATSAPP.md](WHATSAPP.md). Meta mesaj başına ücret alır.
- **Ayarlı değilse:** Telefonda her öğrenci (veya duyuruda 15 kişilik parti) için mesaj uygulaması alıcılar
  ve metin dolu açılır, Gönder'e kullanıcı basar. Web uygulaması kendi başına SMS gönderemez; bu yüzden
  ekran telefondan kullanılmalıdır. Teslimat doğrulanamaz, uygulama "SMS açıldı" kaydı tutar.
- Tüm gönderimler `bildirimler` tablosuna kanal (whatsapp / sms) ve sonuçla kaydedilir.

Devamsızlık metni:
`Sayın veli, öğrenciniz {ad_soyad} {tarih} tarihinde kurumumuza gelmemiştir. {kurum_adi}`

## Veri modeli (SQLite)

| Tablo | Alanlar | Not |
| --- | --- | --- |
| kurum_ayarlari | kurum_adi | Tek satır |
| kullanicilar | ad, soyad, kullanici_adi (benzersiz), telefon, sifre_hash, rol (yonetici / ogretmen), aktif | Şifre scrypt + tuz |
| oturumlar | token, kullanici_id, bitis | Çerezdeki oturum |
| ogrenciler | sinif_id, okul_no, ad, soyad, tc (benzersiz), okul, adres, anne_baba_durumu, aktif | `okul` = öğrencinin gittiği okul; `okul_no` arayüzde "Öğrenci no" |
| veliler | ad, soyad, telefon (benzersiz), sms_alsin | |
| ogrenci_veli | ogrenci_id, veli_id, yakinlik | Çoka-çok |
| dersler | ad (benzersiz) | |
| ders_kayitlari | sinif_id, ders_id, ogretmen_id, tarih, ders_saati, konu, aciklama, odev | (sinif_id, tarih, ders_saati) benzersiz |
| yoklamalar | ogrenci_id, tarih, durum (G / Y / GK / I), alan_kullanici_id, kayit_zamani | (ogrenci_id, tarih) benzersiz |
| duyurular | yazar_id, baslik, icerik, tum_kurum, olusturma | |
| duyuru_siniflari | duyuru_id, sinif_id | |
| bildirimler | gonderen_id, veli_id, ogrenci_id, duyuru_id, telefon, metin, tur (devamsizlik / duyuru / odev), kanal (whatsapp / sms), ilgili_tarih, sonuc, hata | Her gönderim veya açılan SMS |
| donemler | ad, baslangic, bitis, durum (aktif / arsiv), olusturma | Aynı anda tek aktif dönem vardır; arşiv dönemler salt okunurdur |
| siniflar | donem_id, ad, sinif_ogretmeni_id, kopya_kaynagi_id | Sınıf bir döneme aittir; ad dönem içinde benzersizdir. Yeni döneme geçerken sınıflar kopyalanabilir |
| sinif_kayitlari | ogrenci_id, sinif_id, baslangic, bitis, ayrilma_nedeni | Öğrencinin dönem sınıfını ve geçmiş sınıf kayıtlarını tutar; `aktarildi`, `ayrildi` veya `sinif_degisti` olabilir |

**Dönem** adı ve başlangıç/bitiş tarihleri olan çalışma aralığıdır (ör. “2026-2027” veya “Yaz Kursu 2027”). Günlük ekranlar etkin dönemin sınıflarını kullanır. Bir dönemdeki sınıflar, yoklamalar, ders kayıtları ve duyurular dönemle ilişkilidir; yoklama ve ders kaydı sınıf üzerinden döneme bağlanır.

**Arşiv**, tamamlanmış dönemin geçmiş kayıtlarının görüntülenebildiği salt okunur durumdur. Arşivde sınıf, yoklama, ders kaydı veya duyuru değiştirilemez. Yeni döneme geçişte eski dönem arşivlenir ve yeni dönem etkinleştirilir.

**Sınıf kaydı**, öğrencinin belirli bir dönemde hangi sınıfta bulunduğunu ve kaydın ne zaman başladığını/bittiğini gösterir. Öğrenci kişi bilgileri ve velileri dönemden bağımsızdır; sınıf kayıtları dönemler arasındaki sınıf geçmişini korur. Aktif dönemdeki sınıf hızlı erişim için `ogrenciler.sinif_id` alanında da tutulur.

Şema sürümü `PRAGMA user_version` ile tutulur; geçişler `src/lib/db.ts` içindeki `GOCLER` listesindedir. Eski kurulumdaki kayıtlar “Mevcut dönem” adlı aktif döneme bağlanır.

## KVKK

TC kimlik no, adres ve aile durumu kişisel veridir. Yalnızca yönetici görür; listelerde maskelenir
(TC: `123******01`, adres: yalnızca ilçe / il). Veriler sunucudaki SQLite dosyasındadır: sunucuya erişim
sınırlanmalı, dosyanın düzenli yedeği alınmalı, uygulama HTTPS ile yayınlanmalı ve velilerden açık rıza
alınmalıdır. WhatsApp kullanılıyorsa veli telefonları ve mesaj metinleri Meta'ya iletilir.

## Sonraki adımlar (kapsam dışı)

Not / sınav takibi, ders programı, raporlar ve Excel dışa/içe aktarım, otomatik yedekleme, WhatsApp iletim
durumu için webhook.
