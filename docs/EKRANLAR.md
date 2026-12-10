# Öğrenci Takip – Ekranlar

Uygulamadaki ekranların düzeni, durumları ve kuralları. Kod karşılıkları parantez içinde (`src/app/...`).
Telefon öncelikli tasarlanmıştır; 768 px ve üstünde alt sekme çubuğu yerine sol menü görünür.

## Tasarım sistemi

Renk ve köşe değerleri `src/app/globals.css` (`@theme`, `@utility`), ortak bileşenler `src/components/ui.tsx` içindedir. Bileşen adları için `.claude/skills/component-naming`.

### Renkler

| Ad | Hex | Kullanım | Beyaz üzerinde kontrast |
| --- | --- | --- | --- |
| primary | #1D4ED8 | Ana butonlar, seçili sekme, bağlantılar | 6.7:1 (AA) |
| primary-soft | #DBEAFE | Bilgi kutusu, rozet zemini | – |
| ink | #111827 | Ana metin | 17:1 |
| muted | #4B5563 | Yardımcı metin, etiketler | 7.6:1 |
| line | #D1D5DB | Kart ve alan kenarlıkları | – |
| surface-muted | #F9FAFB | Ekran zemini | – |
| (white) | #FFFFFF | Kartlar, listeler | – |
| present (Geldi) | #15803D | Yoklama G | 5.0:1 |
| absent (Gelmedi) | #B91C1C | Yoklama Y, hata, silme | 6.5:1 |
| late (Geç) | #B45309 | Yoklama GK, uyarı | 5.0:1 |
| excused (İzinli) | #6D28D9 | Yoklama İ | 7.1:1 |

Yoklama durumları yalnızca renkle değil harfle de ayrılır (G, Y, GK, İ).

### Tipografi ve ölçüler

| Stil | Boyut / satır | Ağırlık | Kullanım |
| --- | --- | --- | --- |
| title | 24 / 32 | 700 | Ekran başlığı |
| heading | 18 / 24 | 600 | Kart ve bölüm başlığı |
| body | 16 / 24 | 400 | Ana metin, liste satırı |
| label | 14 / 20 | 500 | Form etiketi, buton metni |
| caption | 12 / 16 | 400 | Yardımcı metin |

- Yazı tipi Inter (Türkçe karakterler için latin-ext).
- Boşluk ölçeği 4, 8, 12, 16, 24, 32. Ekran kenar boşluğu 16.
- Köşe: kart 12, buton ve alan 8, rozet hap.
- En küçük dokunma alanı 44x44; liste satırı en az 56; buton yüksekliği 48.

### Ortak bileşenler

| Bileşen | Tanım |
| --- | --- |
| PageHeader | Başlık, alt başlık, geri bağlantısı, sağda eylem |
| Card, Badge, Notice, ListRow | Beyaz kart; durum rozeti (renk + metin); bilgi kutusu (`aria-live`); tüm satırı bağlantı olan liste satırı |
| TextField, TextArea, ChipGroup | Etiket üstte, yardım veya hata altta; hap şeklinde radyo / onay kutusu (JavaScript gerektirmez) |
| SubmitButton | Form gönderilirken pasifleşir, "Kaydediliyor…" gösterir |
| StickyActionBar | Formun altında sabit kaydet çubuğu (başparmak erişiminde) |
| ConfirmButton | Silme / pasife alma öncesi onay sorar |
| MaskedValue | TC ve adresi maskeli gösterir, "Göster" ile kısa süre açar |
| SmsButton | Telefonun mesaj uygulamasını alıcı ve metin dolu açar, kaydını tutar |
| EmptyState | İkon + cümle + (varsa) eylem |
| AppNavigation | Telefonda alt sekme çubuğu, masaüstünde sol menü |

## Akış

- Açılış: kurum yoksa → **Kurulum** (`/kurulum`); oturum yoksa → **Giriş** (`/giris`); varsa role göre menü.
- Öğretmen menüsü: **Bugün · Öğrenciler · Dersler · Duyurular · Profil**
- Yönetici menüsü: **Panel · Öğrenciler · Dersler · Duyurular · Kurum**
- Yoklama (`/yoklama/[sinifId]`) → gelmeyen varsa Velilere bildirim (`/bildirim/devamsiz`)
- Öğrenciler (`/ogrenciler`) → Öğrenci detayı (`/ogrenciler/[id]`) → Öğrenci formu (`/duzenle`) / Veli formu (`/veli`)
- Duyurular (`/duyurular`) → Yeni duyuru → Toplu bildirim (`/bildirim/toplu?duyuru=`)

## Ortak ekranlar

### Kurulum (`/kurulum`, `SetupForm`)
Kurum adı (örn. Başarı Dershanesi) + yönetici ad, soyad, kullanıcı adı (3–30, küçük harf / rakam / nokta), şifre (en az 8) ve tekrarı.
Bilgi: "Tüm veriler yalnızca bu telefonda saklanır."

### Giriş (`/giris`, `LoginForm`)
Kurum adı, kullanıcı adı, şifre (göster/gizle), "Giriş yap", "Şifremi unuttum" (→ "Şifrenizi kurum yöneticiniz sıfırlayabilir.").
Hatalar: "Kullanıcı adı veya şifre hatalı." · 5 hatada "Çok fazla deneme. 5 dakika sonra tekrar deneyin."

### Profil / Kurum (`/profil`, `/kurum`)
Kullanıcı kartı, (yönetici) Kurum yönetimi bağlantıları, Şifre değiştir, Çıkış yap, sürüm.

## Öğretmen ekranları

### Bugün (`/`, öğretmen)
- "Günaydın, [Ad]" + tarih.
- Sınıf öğretmeni olduğu her sınıf için yoklama kartı: rozet "Alınmadı" / "Alındı · N devamsız", "Yoklama al" / "Yoklamayı düzenle", bildirim bekleyen varsa "N öğrencinin velisine bildirim gönder".
- Bugün gelmeyenler (rozet: Bildirildi / Bildirim bekliyor), bugünkü ders kayıtları + "+ Ders kaydı".
- Boş: "Size atanmış sınıf yok. Kurum yöneticinize başvurun."

### Yoklama al (`/yoklama/[sinifId]`, `AttendanceForm`)
- Başlık "7-A · Yoklama", tarih (öğretmende yalnızca bugün; yönetici son 30 gün içinde ‹ › ile gezer).
- Özet şeridi: "N öğrenci · G · Y · GK · İ" + "Tümü geldi".
- Liste (öğrenci no sırasıyla): no, ad soyad, sağda 4 bölmeli G / Y / GK / İ düğmesi (her biri 44x44). "Gelmedi" satırı kırmızı zemin.
- Daha önce kaydedildiyse: "Bu yoklama 08:42'de kaydedildi. Değişiklikler güncellenir."
- Alt bar: "Yoklamayı kaydet". Gelmeyen varsa doğrudan Velilere bildirim ekranına geçer.
- Yetkisizse: "Bu sınıfın yoklamasını yalnızca sınıf öğretmeni veya yönetici alabilir."

### Velilere bildirim (`/bildirim/devamsiz`, `AbsenceNotifier`)
- Yalnızca "Gelmedi" öğrenciler; her öğrenci kartında velileri ve onay kutuları (bildirim istemeyen veli soluk ve işaretsiz).
- Rozet: Bildirilmedi / WhatsApp ✓ / SMS açıldı ✓ / Gönderilemedi. Velisi yoksa "Kayıtlı veli telefonu yok, bu öğrenci atlanır."
- **WhatsApp ayarlıysa:** alt çubukta "WhatsApp ile gönder (N veli)"; sonuç ve hatalar sayfada listelenir.
- **Ayarlı değilse:** düzenlenebilir mesaj + SMS sayacı + örnek mesaj; her öğrenci kartında "SMS uygulamasını aç (N veli)".

### Dersler ve ders kaydı (`/dersler`, `/dersler/yeni`, `/dersler/[id]`, `LessonForm`)
- Liste tarihe göre gruplu: "3. ders · Matematik · 7-A", alt satır konu ve ödev.
- Form: tarih, sınıf, ders, ders saati (1–8), "İşlenen konu" (zorunlu, ≤120), açıklama (≤1000), ödev (≤500), "Geçen dersin konusu: …".
- "Ödev varsa kaydettikten sonra velilere bildir" işaretliyse toplu bildirim ekranı açılır; kayıt ekranında "Ödevi bildir" bağlantısı da vardır.

### Duyurular (`/duyurular`, `/duyurular/yeni`, `/bildirim/toplu`, `AnnouncementForm`, `BulkNotifier`)
- Liste: başlık, hedef ("7-A" / "Tüm kurum"), tarih, "N bildirim".
- Yeni duyuru: başlık (≤80, mesaja eklenmez), mesaj + sayaç ("2 SMS olarak gidecek" uyarısı), Kime (hap seçim), "Alıcı: N veli".
- Onaydan sonra toplu bildirim: WhatsApp ayarlıysa tek tuşla herkese; değilse "Parti 1/4 · 15 alıcı" halinde SMS uygulaması.

## Yönetici ekranları

### Panel (`/`, yönetici)
Kurum adı + tarih; üç sayaç (Bugün devamsız, Yoklaması alınmadı, Bildirim bekleyen); sınıfların yoklama listesi (→ Yoklama); bugün gelmeyenler (→ Öğrenci detayı); bugün girilen dersler.
"Tüm sınıfların yoklaması alındı." bilgisi.

### Öğrenciler (`/ogrenciler`)
"Öğrenci ekle", arama (ad, soyad, öğrenci no, TC son 4 hane), sınıf ve aktif / pasif filtresi.
Satır: ad soyad, alt satır sınıf · öğrenci no · maskeli TC.

### Öğrenci detayı (`/ogrenciler/[id]`)
Başlıkta "Düzenle"; TC (maskeli, "Göster" 10 sn açık kalır), gittiği okul, anne-baba durumu, adres (ilçe / il, "Göster");
veliler (Ara, SMS, kaldır; satıra dokununca düzenle), "+ Veli ekle"; devamsızlık sayıları ve son kayıtlar; "Öğrenciyi pasife al".
Öğretmen görünümünde TC, adres ve aile durumu yoktur.

### Öğrenci formu (`/ogrenciler/yeni`, `/ogrenciler/[id]/duzenle`, `StudentForm`)

| Alan | Kural | Hata metni |
| --- | --- | --- |
| Öğrenci no | Zorunlu, 1–6 rakam | "Öğrenci numarasını girin." |
| Ad / Soyad | Zorunlu, 2–50, yalnızca harf | "Ad en az 2 harf olmalı." |
| TC kimlik no | 11 hane, ilk hane 0 değil, algoritma, benzersiz | "TC kimlik numarası geçersiz." / "Bu TC ile kayıtlı bir öğrenci var." |
| Gittiği okul | Zorunlu, en az 3 karakter | "Öğrencinin gittiği okulu girin." |
| Sınıf | Zorunlu | "Sınıf seçin." |
| Anne-baba durumu | Zorunlu | "Anne-baba durumunu seçin." |
| Adres | 10–300 karakter, sonuna ilçe / il | "Adres en az 10 karakter olmalı." |

TC algoritması: 1, 3, 5, 7, 9. hanelerin toplamının 7 katından 2, 4, 6, 8. hanelerin toplamı çıkarılır; 10'a bölümünden
kalan 10. haneyi verir. İlk 10 hanenin toplamının 10'a bölümünden kalan 11. haneyi verir.
Yeni öğrenci kaydedilince "Veli eklemek ister misiniz?" → Veli formu.

### Veli formu (`/ogrenciler/[id]/veli`, `GuardianForm`)
Ad, soyad, cep telefonu (05XX XXX XX XX, "Geçerli bir cep telefonu girin."), yakınlık, "Bildirim alsın" anahtarı.
Numara kayıtlıysa: "Bu numara [Ad] adına kayıtlı. Bu veliyi öğrenciye bağlamak ister misiniz?"

### Kurum yönetimi (`/kurum/*`)
- **Sınıflar:** ad (benzersiz) + sınıf öğretmeni; öğrencisi olan sınıf silinemez.
- **Öğretmenler:** ad, soyad, kullanıcı adı, telefon, şifre, rol, aktif.
- **Dersler:** ekle / sil; "Örnek dersleri ekle" ile hazır liste.
- **Bildirim geçmişi:** tür filtresi; kanal (WhatsApp / SMS) ve sonuç; satıra dokununca metin ve hata.
- **Kurum ayarları:** kurum adı (mesaj sonuna eklenir), WhatsApp bağlantı durumu, KVKK uyarısı.

## İş kuralları

| Konu | Karar |
| --- | --- |
| Yoklamayı kim alır | Sınıf öğretmeni veya yönetici |
| Yoklama düzeltme | Öğretmen aynı gün, yönetici son 30 gün |
| Geç kalana / izinliye bildirim | Yok; yalnızca "Gelmedi" için |
| Bildirim zamanı | Yoklama kaydedilince bildirim ekranı hemen açılır |
| Bildirim kanalı | WhatsApp Business (ayarlıysa), değilse yoklamayı alanın telefonundaki mesaj uygulaması |
| Devamsızlık uyarısı | 10 gün ve üzeri kırmızı rozet |
| Sıralama | Öğrenci no |
