# Öğrenci Takip – Ekranlar

Uygulamadaki ekranların düzeni, durumları ve kuralları. Kod karşılıkları parantez içinde (`src/app/...`).

## Tasarım sistemi

Tüm değerler `src/theme.ts` içinde, ortak bileşenler `src/components/ui.tsx` içindedir.

### Renkler

| Ad | Hex | Kullanım | Beyaz üzerinde kontrast |
| --- | --- | --- | --- |
| primary | #1D4ED8 | Ana butonlar, seçili sekme, bağlantılar | 6.7:1 (AA) |
| primarySoft | #DBEAFE | Bilgi kutusu, rozet zemini | – |
| text | #111827 | Ana metin | 17:1 |
| muted | #4B5563 | Yardımcı metin, etiketler | 7.6:1 |
| border | #D1D5DB | Kart ve alan kenarlıkları | – |
| background | #F9FAFB | Ekran zemini | – |
| surface | #FFFFFF | Kartlar, listeler | – |
| success (Geldi) | #15803D | Yoklama G | 5.0:1 |
| danger (Gelmedi) | #B91C1C | Yoklama Y, hata, silme | 6.5:1 |
| warning (Geç) | #B45309 | Yoklama GK, uyarı | 5.0:1 |
| info (İzinli) | #6D28D9 | Yoklama İ | 7.1:1 |

Yoklama durumları yalnızca renkle değil harfle de ayrılır (G, Y, GK, İ).

### Tipografi ve ölçüler

| Stil | Boyut / satır | Ağırlık | Kullanım |
| --- | --- | --- | --- |
| title | 24 / 32 | 700 | Ekran başlığı |
| heading | 18 / 24 | 600 | Kart ve bölüm başlığı |
| body | 16 / 24 | 400 | Ana metin, liste satırı |
| label | 14 / 20 | 500 | Form etiketi, buton metni |
| caption | 12 / 16 | 400 | Yardımcı metin |

- Sistem yazı tipi (iOS SF Pro, Android Roboto).
- Boşluk ölçeği 4, 8, 12, 16, 24, 32. Ekran kenar boşluğu 16.
- Köşe: kart 12, buton ve alan 8, rozet hap.
- En küçük dokunma alanı 44x44; liste satırı en az 56; buton yüksekliği 48.

### Ortak bileşenler

| Bileşen | Tanım |
| --- | --- |
| Ekran | Kaydırılabilir içerik + isteğe bağlı alt sabit bar (ana eylem başparmak erişiminde) |
| Buton | primary, secondary, danger, text. Yüklenirken spinner, tekrar basılamaz |
| Alan | Etiket üstte, yardım veya hata metni altta; hata hem renk hem ikonla |
| Haplar | Tekli / çoklu seçim için hap düğmeler (sınıf, ders, anne-baba durumu, yakınlık) |
| Kart, Rozet, Satır | Beyaz kart; durum rozeti (renk + metin); tüm satırı dokunulabilir liste satırı |
| Bos, HataDurumu, Yukleniyor | Boş durum (ikon + cümle + eylem), hata + "Tekrar dene", yükleniyor |
| sor / bildir | Onay ve bilgi diyalogları (iOS Alert, Android diyalog, web confirm) |

## Akış

- Açılış: kurum yoksa → **Kurulum**; oturum yoksa → **Giriş**; varsa role göre sekmeler.
- Öğretmen sekmeleri: **Bugün · Öğrenciler · Dersler · Duyurular · Profil**
- Yönetici sekmeleri: **Panel · Öğrenciler · Dersler · Duyurular · Kurum**
- Yoklama → (gelmeyen varsa) Velilere SMS
- Öğrenciler → Öğrenci detayı → Öğrenci formu / Veli formu
- Duyurular → Yeni duyuru → Toplu SMS

## Ortak ekranlar

### Kurulum (`kurulum.tsx`)
Kurum adı (örn. Başarı Dershanesi) + yönetici ad, soyad, kullanıcı adı (3–30, küçük harf / rakam / nokta), şifre (en az 8) ve tekrarı.
Bilgi: "Tüm veriler yalnızca bu telefonda saklanır."

### Giriş (`giris.tsx`)
Kurum adı, kullanıcı adı, şifre (göster/gizle), "Giriş yap", "Şifremi unuttum" (→ "Şifrenizi kurum yöneticiniz sıfırlayabilir.").
Hatalar: "Kullanıcı adı veya şifre hatalı." · 5 hatada "Çok fazla deneme. 5 dakika sonra tekrar deneyin."

### Profil / Kurum (`(sekmeler)/diger.tsx`)
Kullanıcı kartı, (yönetici) Kurum yönetimi bağlantıları, Şifre değiştir, Çıkış yap, sürüm.

## Öğretmen ekranları

### Bugün (`(sekmeler)/index.tsx`)
- "Günaydın, [Ad]" + tarih.
- Sınıf öğretmeni olduğu her sınıf için yoklama kartı: rozet "Alınmadı" / "Alındı · N devamsız", "Yoklama al" / "Yoklamayı düzenle", SMS bekleyen varsa "N öğrencinin velisine SMS gönder".
- Bugün gelmeyenler (rozet: SMS açıldı / SMS bekliyor), bugünkü ders kayıtları + "+ Ders kaydı".
- Boş: "Size atanmış sınıf yok. Kurum yöneticinize başvurun."

### Yoklama al (`yoklama/[sinifId].tsx`)
- Başlık "7-A · Yoklama", tarih (öğretmende yalnızca bugün; yönetici son 30 gün içinde ‹ › ile gezer).
- Özet şeridi: "N öğrenci · G · Y · GK · İ" + "Tümü geldi".
- Liste (öğrenci no sırasıyla): no, ad soyad, sağda 4 bölmeli G / Y / GK / İ düğmesi (her biri 44x44). "Gelmedi" satırı kırmızı zemin.
- Daha önce kaydedildiyse: "Bu yoklama 08:42'de kaydedildi. Değişiklikler güncellenir."
- Alt bar: "Yoklamayı kaydet". Gelmeyen varsa doğrudan Velilere SMS ekranına geçer.
- Yetkisizse: "Bu sınıfın yoklamasını yalnızca sınıf öğretmeni veya yönetici alabilir."

### Velilere SMS (`sms/devamsiz.tsx`)
- Düzenlenebilir şablon + karakter / SMS sayacı + örnek mesaj önizlemesi.
- Yalnızca "Gelmedi" öğrenciler; her öğrenci kartında velileri ve onay kutuları (SMS istemeyen veli soluk ve işaretsiz).
- Rozet: Gönderilmedi / Gönderildi ✓ / Açıldı ✓ / İptal edildi. Velisi yoksa "Kayıtlı telefon yok, bu öğrenci atlanır."
- Alt bar: "Sıradaki: [Ad] (N veli)" + "SMS uygulamasını aç (1/3)"; hepsi bitince "Bitti".
- Cihaz SMS gönderemiyorsa: "Bu cihaz SMS gönderemiyor."

### Dersler ve ders kaydı (`(sekmeler)/dersler.tsx`, `ders/kayit.tsx`)
- Liste tarihe göre gruplu: "3. ders · Matematik · 7-A", alt satır konu ve ödev.
- Form: tarih, sınıf, ders, ders saati (1–8), "İşlenen konu" (zorunlu, ≤120), açıklama (≤1000), ödev (≤500), "Geçen dersin konusu: …".
- Ödev varsa kaydettikten sonra "Ödevi bu sınıfın velilerine SMS ile göndermek ister misiniz?"

### Duyurular (`(sekmeler)/duyurular.tsx`, `duyuru/yeni.tsx`, `sms/toplu.tsx`)
- Liste: başlık, hedef ("7-A" / "Tüm kurum"), tarih, "N SMS açıldı".
- Yeni duyuru: başlık (≤80, SMS'e eklenmez), mesaj + sayaç ("2 SMS olarak gidecek" uyarısı), Kime (hap seçim), "Alıcı: N veli".
- Onay: "N veliye SMS gönderilecek. Mesajlar bu telefonun hattından gider." → Toplu SMS: "Parti 1/4 · 15 alıcı".

## Yönetici ekranları

### Panel (`(sekmeler)/index.tsx`)
Kurum adı + tarih; üç sayaç (Bugün devamsız, Yoklaması alınmadı, SMS bekleyen öğrenci); sınıfların yoklama listesi (→ Yoklama); bugün gelmeyenler (→ Öğrenci detayı); bugün girilen dersler.
"Tüm sınıfların yoklaması alındı." bilgisi.

### Öğrenciler (`(sekmeler)/ogrenciler.tsx`)
"Öğrenci ekle", arama (ad, soyad, öğrenci no, TC son 4 hane), sınıf ve aktif / pasif filtresi.
Satır: ad soyad, alt satır sınıf · öğrenci no · maskeli TC.

### Öğrenci detayı (`ogrenci/[id].tsx`)
Başlıkta "Düzenle"; TC (maskeli, "Göster" 10 sn açık kalır), gittiği okul, anne-baba durumu, adres (ilçe / il, "Göster");
veliler (Ara, SMS, kaldır; satıra dokununca düzenle), "+ Veli ekle"; devamsızlık sayıları ve son kayıtlar; "Öğrenciyi pasife al".
Öğretmen görünümünde TC, adres ve aile durumu yoktur.

### Öğrenci formu (`ogrenci/form.tsx`)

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

### Veli formu (`veli/form.tsx`)
Ad, soyad, cep telefonu (05XX XXX XX XX, "Geçerli bir cep telefonu girin."), yakınlık, "SMS alsın" anahtarı.
Numara kayıtlıysa: "Bu numara [Ad] adına kayıtlı. Bu veliyi öğrenciye bağlamak ister misiniz?"

### Kurum yönetimi (`kurum/*`)
- **Sınıflar:** ad (benzersiz) + sınıf öğretmeni; öğrencisi olan sınıf silinemez.
- **Öğretmenler:** ad, soyad, kullanıcı adı, telefon, şifre, rol, aktif.
- **Dersler:** ekle / sil; "Örnek dersleri ekle" ile hazır liste.
- **SMS geçmişi:** tür filtresi; satıra dokununca metin. "İletim durumu uygulamaya bildirilmez."
- **Kurum ayarları:** kurum adı (SMS sonuna eklenir) + KVKK uyarısı.

## İş kuralları

| Konu | Karar |
| --- | --- |
| Yoklamayı kim alır | Sınıf öğretmeni veya yönetici |
| Yoklama düzeltme | Öğretmen aynı gün, yönetici son 30 gün |
| Geç kalana / izinliye SMS | Yok; SMS yalnızca "Gelmedi" için |
| SMS zamanı | Yoklama kaydedilince SMS ekranı hemen açılır |
| SMS hangi telefondan | Yoklamayı alanın telefonundan |
| Devamsızlık uyarısı | 10 gün ve üzeri kırmızı rozet |
| Sıralama | Öğrenci no |
