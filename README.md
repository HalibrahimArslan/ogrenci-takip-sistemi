# Student Tracking System (Öğrenci Takip)

Dershaneler için sade bir öğrenci takip uygulaması: günlük yoklama, veli bildirimi, ders takibi ve duyurular.
Tek bir **Next.js** projesi (arayüz + sunucu), veritabanı **SQLite**. Telefon öncelikli, responsive ve
**PWA** olarak telefonun ana ekranına eklenebilir. Veliler uygulamayı kullanmaz; mesajları **WhatsApp Business**
(ayarlıysa otomatik) veya telefonun mesaj uygulaması üzerinden alır.

## Çalıştırma

Node.js 22.13 veya üstü gerekir (yerleşik `node:sqlite` kullanılır; ek veritabanı kurulumu yok).

```bash
npm install
npm run dev          # geliştirme: http://localhost:3000
```

Üretim:

```bash
npm run build
npm start            # varsayılan port 3000
```

İlk açılışta kurum (dershane) adı ve yönetici hesabı oluşturulur. Veriler SQLite veritabanında saklanır
(`DB_PATH` ile değiştirilebilir). Telefona PWA olarak kurulabilmesi için uygulama HTTPS ile yayınlanmalıdır.

WhatsApp ile otomatik bildirim için yönetici Kurum → Kurum ayarları → WhatsApp ayarları ekranından bilgileri girer:
[docs/WHATSAPP.md](docs/WHATSAPP.md).

## Özellikler

| Modül | Yönetici | Öğretmen |
| --- | --- | --- |
| Ana sayfa | Panel: devamsız sayısı, yoklaması alınmamış sınıflar, bildirim bekleyenler | Bugün: sınıfının yoklaması, ders kayıtları |
| Öğrenciler | Tüm öğrenciler; ekle, düzenle, pasife al; TC ve adres maskeli | Yalnızca kendi sınıfı; TC ve adres görünmez |
| Veliler | Öğrenci başına birden fazla veli; aynı telefon kardeşlere bağlanır | Ara / mesaj bağlantıları |
| Yoklama | Son 30 gün | Yalnızca bugün, kendi sınıfı |
| Veli bildirimi | "Gelmedi" olanların velilerine; WhatsApp veya SMS uygulaması | Aynı |
| Ders takibi | Tüm kayıtlar | Kendi kayıtları; konu, açıklama, ödev; ödev velilere bildirilebilir |
| Duyurular | Tüm kurum veya sınıf seçerek | Kendi sınıfı |
| Kurum | Sınıflar, öğretmenler, dersler, bildirim geçmişi, kurum adı | – |

Yoklama kodları: **G** geldi, **Y** gelmedi, **GK** geç kaldı, **İ** izinli.

Kod, dosya, veritabanı ve URL adları İngilizce; yalnızca kullanıcıya görünen metin Türkçe.

## Dokümanlar

- [Tasarım dokümanı](docs/ARCHITECTURE.md): kararlar, roller, veri modeli, bildirimler, KVKK
- [Ekranlar](docs/SCREENS.md): tasarım sistemi, ekran düzenleri, doğrulama kuralları
- [WhatsApp kurulumu](docs/WHATSAPP.md): Meta hesabı, şablonlar, ekrandan kurulum

## Klasör yapısı

```
src/
  app/
    (auth)/          Kurulum ve giriş
    (app)/          Oturum gerektiren sayfalar (İngilizce URL'ler: /students, /attendance/...)
    manifest.ts       PWA manifesti
  components/         Paylaşılan bileşenler (İngilizce adlar; bkz. component-naming skill)
  lib/
    db.ts             SQLite bağlantısı ve şema geçişleri
    queries.ts        Okuma sorguları (İngilizce tanımlayıcılarla)
    actions/          Server Actions (yazma işlemleri; her biri yetki kontrol eder)
    session.ts        Oturum çerezi, şifre (scrypt), yetki
    whatsapp.ts       WhatsApp Cloud API istemcisi
public/               Servis çalışanı (sw.js), ikonlar, çevrimdışı sayfası
.claude/skills/       Claude Code skill'leri
```

## Geliştirme

```bash
npm run typecheck
npm run lint
npm run build
```

`.claude/skills/` içinde proje skill'leri vardır: `component-naming` (bileşen adlandırma), `mobile-designer`
(ekran tasarımı), `impeccable` (arayüz kalitesi), `vercel-react-best-practices`, `vercel-composition-patterns`,
`web-design-guidelines`, `typescript-advanced-types`. Kaynak ve lisans bilgileri her skill klasöründedir.
