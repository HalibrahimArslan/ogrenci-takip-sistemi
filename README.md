# Student Tracking System (Öğrenci Takip)

Tek kurum (dershane) için sade bir öğrenci takip uygulaması (React Native + Expo SDK 58).
Sunucu yoktur: tüm veriler telefondaki SQLite veritabanında tutulur. Veliler uygulamayı kullanmaz,
yalnızca telefonun kendi SMS uygulaması üzerinden SMS alır.

## Çalıştırma

```bash
npm install
npx expo start            # QR kodu Expo Go ile okutun (Android / iOS)
npx expo start --web      # tarayıcıda deneme (SMS gönderimi web'de çalışmaz)
```

İlk açılışta kurum (dershane) adı ve yönetici hesabı oluşturulur. Yönetici, Kurum sekmesinden öğretmen
hesaplarını, sınıfları ve dersleri ekler.

## Özellikler

| Modül | Yönetici | Öğretmen |
| --- | --- | --- |
| Ana sayfa | Panel: devamsız sayısı, yoklaması alınmamış sınıflar | Bugün: sınıfının yoklaması, ders kayıtları |
| Öğrenciler | Tüm öğrenciler; ekle, düzenle, pasife al; TC ve adres maskeli, "Göster" ile açılır | Yalnızca kendi sınıfı; TC ve adres görünmez |
| Veliler | Öğrenci başına birden fazla veli; aynı telefon kardeşlere bağlanır | Ara / SMS butonları |
| Yoklama | Son 30 gün | Yalnızca bugün, kendi sınıfı |
| Devamsızlık SMS'i | Kaydedince "Gelmedi" olanların velilerine öğrenci adıyla ayrı mesaj | Aynı |
| Ders takibi | Tüm kayıtlar | Kendi kayıtları; konu, açıklama, ödev; ödev velilere SMS ile |
| Duyurular | Tüm kurum veya sınıf seçerek | Kendi sınıfı |
| Kurum | Sınıflar, öğretmenler, dersler, SMS geçmişi, kurum adı | – |

Yoklama kodları: **G** geldi, **Y** gelmedi, **GK** geç kaldı, **İ** izinli. SMS yalnızca "Gelmedi" için önerilir.

## Dokümanlar

- [Tasarım dokümanı](docs/TASARIM.md): kararlar, roller, veri modeli, SMS, KVKK
- [Ekranlar](docs/EKRANLAR.md): tasarım sistemi, ekran düzenleri, doğrulama kuralları
- `.claude/skills/`: Claude Code için `mobile-designer` ve `impeccable` skill'leri

## Klasör yapısı

```
src/
  app/            Ekranlar (Expo Router; dosya = ekran)
    (sekmeler)/   Alt sekmeler: Ana sayfa, Öğrenciler, Dersler, Duyurular, Kurum/Profil
    yoklama/      Yoklama al
    sms/          Devamsızlık SMS'i ve toplu (duyuru / ödev) SMS
    ogrenci/ veli/ ders/ duyuru/ kurum/
  components/     Ortak bileşenler (ui.tsx)
  db/             SQLite şeması ve sorgular
  lib/            Oturum, doğrulama (TC algoritması), SMS, tarih yardımcıları
  theme.ts        Renk, yazı ve boşluk ölçüleri
```

## Bilinmesi gerekenler

- **Kurum ve okul ayrı:** Kurum, uygulamayı kullanan dershanedir (SMS'lerin sonuna adı eklenir).
  Öğrenci kaydındaki "Gittiği okul" alanı, öğrencinin devam ettiği okuldur.

- **Veriler tek telefonda.** Uygulama silinirse veya telefon kaybolursa veriler de gider. Öğretmenler
  aynı telefonda kendi hesaplarıyla giriş yapar; birden fazla telefon arasında senkronizasyon yoktur.
- **SMS:** `expo-sms` telefonun SMS uygulamasını alıcı ve metinle açar, kullanıcı Gönder'e basar.
  iOS "gönderildi / iptal" bilgisini döndürür, Android döndürmez ("açıldı" olarak kaydedilir).
  Toplu gönderimde alıcılar 15'li partiler halinde açılır.
- **KVKK:** TC, adres ve aile durumu kişisel veridir; telefonu ekran kilidiyle koruyun.
- Şifreler SHA-256 + tuz ile saklanır.

## Geliştirme

```bash
npx tsc --noEmit   # tip kontrolü
npx expo lint      # lint
```
