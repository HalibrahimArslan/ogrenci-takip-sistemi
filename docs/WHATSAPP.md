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
Şablon adları `.env` içinden değiştirilebilir.

| Ad | Gövde metni | Parametreler |
| --- | --- | --- |
| `devamsizlik_bildirimi` | `Sayın veli, öğrenciniz {{1}} {{2}} tarihinde kurumumuza gelmemiştir. {{3}}` | 1: öğrenci adı soyadı, 2: tarih (10.12.2026), 3: kurum adı |
| `kurum_duyurusu` | `Sayın veli, {{1}} duyurusu: {{2}}` | 1: kurum adı, 2: duyuru metni |
| `odev_bildirimi` | `Sayın veli, {{1}} tarihli {{2}} dersi ödevi: {{3}} {{4}}` | 1: tarih, 2: ders, 3: ödev, 4: kurum adı |

Meta, promosyon içeren metinleri "Marketing" kategorisine alabilir; duyurularda kampanya/indirim dili
kullanmayın. Parametre değerleri satır sonu içeremez; uygulama bunları tek satıra indirir.

## Uygulama tarafı

Sunucuda `.env.local` dosyasına (bkz. `.env.example`):

```
WHATSAPP_TOKEN=<kalıcı erişim anahtarı>
WHATSAPP_PHONE_NUMBER_ID=<telefon numarası kimliği>
```

Sunucuyu yeniden başlatın. Kurum → Kurum ayarları ekranında "WhatsApp Business bağlı" görünür.
Gönderim sonuçları Kurum → Bildirim geçmişi ekranında listelenir; Meta'nın verdiği hata mesajları da orada görünür.

Notlar:

- Anahtar yalnızca sunucuda durur, tarayıcıya gönderilmez. `.env.local` dosyasını git'e eklemeyin.
- Meta'nın "kabul edildi" yanıtı mesajın iletildiği anlamına gelmez; iletim/okundu bilgisi için webhook
  kurulması gerekir (bu sürümde yok).
- Yerel test için `WHATSAPP_API_BASE` ile sahte bir sunucuya yönlendirilebilir.
