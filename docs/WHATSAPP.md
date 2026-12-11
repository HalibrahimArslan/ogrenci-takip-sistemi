# WhatsApp Business kurulumu

Uygulama veli bildirimlerini (devamsızlık, duyuru, ödev) **WhatsApp Cloud API** ile otomatik gönderir.
WhatsApp ayarlı değilse her bildirim için telefonun mesaj uygulaması `sms:` bağlantısıyla açılır ve
Gönder'e kullanıcı basar.

> WhatsApp, kurumun başlattığı mesajlarda yalnızca **Meta'nın onayladığı şablonlara** izin verir.
> Serbest metin ancak veli son 24 saatte kuruma yazmışsa gönderilebilir; bu uygulama her zaman şablon kullanır.

## Meta tarafında yapılacaklar (kurum yöneticisi)

1. **Meta Business hesabı** açın (business.facebook.com) ve mümkünse işletme doğrulamasını yapın.
2. **developers.facebook.com** üzerinde bir uygulama oluşturun ve **WhatsApp** kullanım senaryosunu ekleyin.
   API Setup ekranında bir **WhatsApp Business hesabı** bağlayın.
3. **Telefon numarası** ekleyin ve SMS/arama koduyla doğrulayın. Bu numara başka bir WhatsApp
   hesabında kullanılmamalıdır. Görünen ad (kurum adı) Meta onayından geçer.
4. **Kalıcı erişim anahtarı** oluşturun: İşletme Ayarları → Sistem kullanıcıları → Ekle → uygulamayı ve
   WhatsApp hesabını "Tam kontrol" ile atayın → Anahtar oluştur. İzinler: `whatsapp_business_messaging`,
   `whatsapp_business_management`. (API Setup'taki geçici anahtar kısa sürede biter.)
5. **Telefon numarası kimliğini** (Phone number ID) API Setup ekranından kopyalayın.
6. Aşağıdaki **üç şablonu** WhatsApp Yöneticisi → Mesaj şablonları bölümünde oluşturun ve onay bekleyin.
7. Bir ödeme yöntemi ekleyin: Meta mesaj başına ücret alır (fiyatlar ülkeye ve kategoriye göre değişir).

## Şablonlar

Dil: **Türkçe (`tr`)**, kategori: **Utility (Hizmet)**. Parametreler sırayla `{{1}}`, `{{2}}`… olmalıdır.
Şablon adları WhatsApp ayarları ekranından değiştirilebilir.

| Ad | Gövde metni | Parametreler |
| --- | --- | --- |
| `devamsizlik_bildirimi` | `Sayın veli, öğrenciniz {{1}} {{2}} tarihinde kurumumuza gelmemiştir. {{3}}` | 1: öğrenci adı soyadı, 2: tarih (10.12.2026), 3: kurum adı |
| `kurum_duyurusu` | `Sayın veli, {{1}} duyurusu: {{2}}` | 1: kurum adı, 2: duyuru metni |
| `odev_bildirimi` | `Sayın veli, {{1}} tarihli {{2}} dersi ödevi: {{3}} {{4}}` | 1: tarih, 2: ders, 3: ödev, 4: kurum adı |

Meta, promosyon içeren metinleri "Marketing" kategorisine alabilir; duyurularda kampanya/indirim dili
kullanmayın. Parametre değerleri satır sonu içeremez; uygulama bunları tek satıra indirir.

## Uygulama tarafı: ekrandan kurulum (yönetici)

WhatsApp bilgileri sunucu dosyasına değil, uygulamanın veritabanına girilir. Sunucuyu yeniden başlatmak gerekmez.

1. Yönetici hesabıyla girin: **Kurum → Kurum ayarları → WhatsApp ayarları** (`/admin/whatsapp`).
2. Alanları doldurun:
   | Alan | Nereden |
   | --- | --- |
   | Kalıcı erişim anahtarı | 4. adımda oluşturduğunuz sistem kullanıcısı anahtarı |
   | Telefon numarası kimliği | API Setup ekranındaki *Phone number ID* (yalnızca rakam; telefon numarasının kendisi değil) |
   | İşletme hesabı kimliği (isteğe bağlı) | *WhatsApp Business Account ID*. Girilirse bağlantı testi şablonların onay durumunu da kontrol eder |
   | Devamsızlık / Duyuru / Ödev şablonu | Meta'da oluşturduğunuz şablon adları (varsayılanlar yukarıdaki tablodaki adlar) |
   | Şablon dili | Şablonu oluşturduğunuz dil kodu, Türkçe için `tr` |
   | Gelişmiş → Graph API sürümü | Genellikle değiştirmeyin (varsayılan `v27.0`) |
3. **Kaydet**'e basın. Ekranın üstünde "WhatsApp bağlı" görünür; bildirim ekranlarında "WhatsApp ile gönder" tuşu çıkar.
4. **Bağlantıyı test et**'e basın. Uygulama kayıtlı bilgilerle Meta'dan numara bilgisini okur (işletme hesabı kimliği
   girildiyse şablon listesini de). Hiçbir veliye mesaj gönderilmez. Sonuç sade bir mesajla gösterilir; örneğin
   "Bağlantı başarılı: Kurum Adı · +90 …" ya da "Erişim anahtarı geçersiz veya süresi dolmuş".

Erişim anahtarı:

- Kaydedildikten sonra ekranda **yalnızca son 4 karakteri** görünür (`••••abcd`). Anahtar tarayıcıya hiç gönderilmez.
- Anahtar alanını **boş bırakıp** kaydederseniz kayıtlı anahtar korunur; yalnızca diğer alanlar değişir.
- Anahtar veritabanında (`whatsapp_settings` tablosu) durur. Veritabanı dosyasına ve yedeklerine erişimi sınırlayın.
- **WhatsApp bağlantısını kaldır** tuşu kayıtlı anahtarı ve kimlikleri siler; bildirimler yeniden SMS bağlantısıyla gider.

## Gönderim ve hatalar

- Gönderim sonuçları **Kurum → Bildirim geçmişi** ekranında listelenir; hata mesajları da orada görünür.
- Meta'nın hata kodları Türkçe, sade bir açıklamaya çevrilir (ör. kod 190: anahtar geçersiz, 132001: şablon bulunamadı,
  131026: veli numarası WhatsApp kullanmıyor).
- Anahtar, şablon veya hesapla ilgili bir hatada sonraki velilere de gönderilemeyeceği için toplu gönderim
  **durdurulur**; ekranda kaç veliye gönderilmediği yazar. Yönetici bu durumda WhatsApp ayarlarına yönlendirilir.
  Sorun giderilene kadar ayarı kaldırıp SMS ile gönderebilirsiniz.
- Meta'nın "kabul edildi" yanıtı mesajın iletildiği anlamına gelmez; iletim/okundu bilgisi için webhook
  kurulması gerekir (bu sürümde yok).

## Geliştirici notları

- Eski kurulumlarda `.env.local` içindeki `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_*` vb.
  artık **okunmaz**. Bu değerleri bir kez yukarıdaki ekrana girin, sonra `.env.local`'den silin.
- Yerel test için yalnızca `WHATSAPP_API_BASE` ile istekler sahte bir sunucuya yönlendirilebilir (kimlik bilgisi değildir).
