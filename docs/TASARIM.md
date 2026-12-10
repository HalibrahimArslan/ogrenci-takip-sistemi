# Öğrenci Takip – Tasarım Dokümanı

Bu doküman uygulamanın kapsamını, kararlarını ve veri modelini anlatır. İlk tasarım yerel bir sunucu
(NestJS + PostgreSQL) öngörüyordu; o kısım **kaldırıldı**. Buradaki her şey koddaki güncel hâli yansıtır.

## Özet ve kararlar

| Konu | Karar |
| --- | --- |
| Platform | React Native + Expo (TypeScript), iOS ve Android tek kod |
| Kurum | Tek kurum (dershane). Uygulamayı kurum yöneticisi ve öğretmenler kullanır |
| Okul | Öğrencinin gittiği okul; öğrenci kaydında ayrı bir alandır, kurumla karıştırılmaz |
| Veliler | Uygulamayı kullanmaz, yalnızca SMS alır. Bir öğrencinin birden fazla velisi olabilir |
| Veri | Sunucu yok. Tüm veriler telefondaki SQLite veritabanında (`expo-sqlite`) |
| SMS | Telefonun kendi SMS uygulamasıyla (`expo-sms`), o telefonun hattından |
| Push bildirim | Yok |
| Arayüz | Sade; tek tema (açık), sistem yazı tipi |

## Roller

Uygulamada iki rol vardır. Veli bir kullanıcı değil, öğrenciye bağlı bir iletişim kaydıdır.
Tüm kullanıcılar aynı telefonda kendi kullanıcı adı ve şifresiyle giriş yapar.

| Rol | Ne yapar | Neyi görür |
| --- | --- | --- |
| Kurum yöneticisi | Sınıf, ders, öğretmen, öğrenci ve veli kayıtlarını yönetir; her sınıfın yoklamasını alabilir (son 30 gün); tüm kuruma veya sınıflara duyuru gönderir | Tüm veriler; TC ve adres maskeli, "Göster" ile açılır |
| Öğretmen | Sınıf öğretmeni olduğu sınıfın bugünkü yoklamasını alır, devamsızların velilerine SMS gönderir, ders kaydı (konu, ödev) girer, kendi sınıfına duyuru gönderir | Yalnızca sınıf öğretmeni olduğu sınıflar; TC ve adres görünmez |

## Özellikler

1. **Kurulum ve giriş**
   - İlk açılışta kurum adı ve yönetici hesabı oluşturulur.
   - Kullanıcı adı + şifre (en az 8 karakter). 5 hatalı denemede 5 dakika kilit.
   - Öğretmen hesaplarını yönetici açar ve şifresini belirler/sıfırlar.
2. **Öğrenci ve veli**
   - Öğrenci: öğrenci no, ad, soyad, TC kimlik no (11 hane, algoritma kontrolü, benzersiz), gittiği okul,
     sınıf, adres, anne-baba durumu (Birlikte, Ayrı / Boşanmış, Anne vefat, Baba vefat, İkisi de vefat).
   - Veli: ad, soyad, cep telefonu (05XX XXX XX XX), yakınlık (Anne, Baba, Vasi, Diğer), "SMS alsın".
   - Aynı telefon başka veliye kayıtlıysa o veli öğrenciye bağlanır (kardeşler).
   - Öğrenci silinmez, pasife alınır; listelerden ve yoklamadan çıkar.
3. **Günlük yoklama**
   - Durumlar: **G** geldi, **Y** gelmedi, **GK** geç kaldı, **İ** izinli. Varsayılan G. Öğrenci başına günde bir kayıt.
   - Kaydedince "Gelmedi" olan varsa doğrudan veli SMS ekranı açılır.
4. **Ders takibi**
   - Tarih, sınıf, ders, ders saati (1–8), işlenen konu (zorunlu), açıklama, ödev.
   - Aynı sınıfın aynı ders saatine ikinci kayıt girilemez. Ödev girilirse velilere SMS önerilir.
   - Ders programı tablosu yoktur (sade tutmak için).
5. **Duyurular**
   - Başlık (yalnızca uygulamada), mesaj (SMS metni), hedef: tüm kurum (yönetici) veya sınıflar.
   - Gönderim öncesi alıcı sayısı gösterilir ve onay istenir.

## SMS nasıl çalışır

Uygulama mesaj metnini ve alıcıları hazırlar, telefonun SMS uygulamasını açar, kullanıcı "Gönder"e basar.

- iOS ve Android kullanıcı onayı olmadan SMS göndermeye izin vermez (Android'de ayrı derleme ve özel izin
  gerekir; iOS'ta hiç mümkün değildir). Tamamen otomatik gönderim için ücretli bir SMS firması gerekir.
- Devamsızlık SMS'i her öğrenci için ayrı açılır (metinde öğrencinin adı geçer).
- Duyuru ve ödev SMS'leri 15 kişilik partiler halinde açılır (operatör grup mesajına çevirmesin diye).
- iOS "gönderildi / iptal" bilgisini döner, Android dönmez ("açıldı" kaydedilir). Teslimat doğrulanamaz.

Devamsızlık şablonu:
`Sayın veli, öğrenciniz {ad_soyad} {tarih} tarihinde kurumumuza gelmemiştir. {kurum_adi}`

## Veri modeli (SQLite)

| Tablo | Alanlar | Not |
| --- | --- | --- |
| kurum_ayarlari | kurum_adi, aktif_kullanici_id | Tek satır |
| kullanicilar | ad, soyad, kullanici_adi (benzersiz), telefon, sifre_hash, tuz, rol (yonetici / ogretmen), aktif | Şifre SHA-256 + tuz |
| siniflar | ad (benzersiz, örn. 7-A), sinif_ogretmeni_id | |
| ogrenciler | sinif_id, okul_no, ad, soyad, tc (benzersiz), okul, adres, anne_baba_durumu, aktif | `okul` = öğrencinin gittiği okul; `okul_no` arayüzde "Öğrenci no" |
| veliler | ad, soyad, telefon (benzersiz), sms_alsin | |
| ogrenci_veli | ogrenci_id, veli_id, yakinlik | Çoka-çok |
| dersler | ad (benzersiz) | |
| ders_kayitlari | sinif_id, ders_id, ogretmen_id, tarih, ders_saati, konu, aciklama, odev | (sinif_id, tarih, ders_saati) benzersiz |
| yoklamalar | ogrenci_id, tarih, durum (G / Y / GK / I), alan_kullanici_id, kayit_zamani | (ogrenci_id, tarih) benzersiz |
| duyurular | yazar_id, baslik, icerik, tum_kurum, olusturma | |
| duyuru_siniflari | duyuru_id, sinif_id | |
| sms_kayitlari | gonderen_id, veli_id, ogrenci_id, duyuru_id, telefon, metin, tur (devamsizlik / duyuru / odev), ilgili_tarih, sonuc | SMS ekranının açıldığı kayıt |

Şema sürümü `PRAGMA user_version` ile tutulur (`src/db/sema.ts`). Sürüm 2, eski "okul" ayarını "kurum" olarak taşır.

## KVKK

TC kimlik no, adres ve aile durumu kişisel veridir. Yalnızca yönetici görür; listelerde maskelenir
(TC: `123******01`, adres: yalnızca ilçe / il). Veriler telefonda kalır; telefon ekran kilidiyle korunmalı,
velilerden açık rıza alınmalıdır. Telefon kaybolur veya uygulama silinirse veriler de gider.

## Sonraki adımlar (kapsam dışı)

Not / sınav takibi, ders programı, raporlar ve Excel dışa/içe aktarım, telefonlar arası eşitleme veya yedek,
SMS firması entegrasyonu.
