# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dershaneler (özel kurslar). Uygulama birden fazla dershaneye kurulacak bir ürün olarak geliştiriliyor; her kurulum tek bir dershaneye hizmet eder.

İki kullanıcı rolü eşit önceliklidir:

- **Öğretmen, telefonda:** Ders başında sınıfta, tek elle ve kısa sürede yoklama alır. Gelmeyen öğrencilerin velilerine bildirim gönderir, ders kaydı ve ödev girer. Yalnızca sınıf öğretmeni olduğu sınıfları görür.
- **Kurum yöneticisi, çoğunlukla bilgisayarda:** Gün içinde devamsızlığı, yoklaması alınmamış sınıfları ve bildirimleri takip eder. Öğrenci, veli, sınıf, öğretmen ve dönem kayıtlarını yönetir, raporlara bakar ve CSV dışa aktarır.

Veliler kullanıcı değildir. Uygulamayı açmazlar, yalnızca WhatsApp veya SMS ile mesaj alırlar.

## Product Purpose

Dershanenin günlük yoklamasını, veli bilgilendirmesini, ders takibini ve duyurularını tek bir yerde sade biçimde toplar. Başarı ölçütleri şunlardır: öğretmen yoklamayı dakikalar içinde alır, gelmeyen öğrencinin velisi aynı gün haberdar olur, yönetici hangi öğrencinin risk altında olduğunu tek bakışta görür.

## Positioning

- Veliye uygulama kurdurmaz; bildirim veliye WhatsApp Business (onaylı şablonlar) veya telefonun mesaj uygulaması üzerinden ulaşır.
- Okul yazılımlarının yarıyıl mantığı yerine dershanenin gerçek düzenine uyar: dönem, adı ve tarihleri olan bir programdır ("2026-2027", "Yaz Kursu 2027"). Yeni döneme sınıflar kopyalanarak geçilir, eski dönem salt okunur arşive alınır.
- Kurulumu hafiftir: tek Next.js uygulaması ve tek SQLite dosyası. Ayrı veritabanı sunucusu veya mobil uygulama mağazası gerekmez; telefona PWA olarak eklenir.

## Operating Context

- Yoklama sınıfta, ders başında telefondan alınır. Kaydedince gelmeyen varsa doğrudan veli bildirimi ekranı açılır.
- WhatsApp ayarlı değilse bildirim telefonun mesaj uygulamasıyla gönderilir. Bu yüzden bildirim ekranları telefondan kullanılmalıdır.
- Yönetici panosu, dönemler, öğrenci durum paneli ve kurum ayarları ağırlıklı olarak masaüstünde kullanılır. Tüm ekranlar yine de telefonda da çalışır.
- Yoklama kodları: **G** geldi, **Y** gelmedi, **GK** geç kaldı, **İ** izinli. Durumlar renkle birlikte her zaman harfle de gösterilir.

## Capabilities and Constraints

- Ayrıntılar `docs/TASARIM.md` ve `docs/EKRANLAR.md` dosyalarındadır; bu dosya onların yerini almaz.
- Next.js monolith (App Router, TypeScript, Tailwind v4), Server Actions ve sunucuda tek SQLite dosyası (`node:sqlite`). Responsive ve PWA; native mobil uygulama kaldırıldı ve yeniden eklenmeyecek.
- **Kurum ≠ okul.** Kurum uygulamayı kullanan dershanedir; öğrencinin `okul` alanı gittiği okuldur.
- KVKK: TC, adres ve aile durumu yalnızca yöneticiye ve maskeli gösterilir. Öğretmen yalnızca kendi sınıflarını görür.
- Arşivdeki dönemler salt okunurdur; geçmiş dönem kayıtları silinmez.
- Arayüz metinleri Türkçe ve sadedir; URL segmentleri ve kaynak dosya/klasör adları İngilizcedir. Veritabanı ve kod tanımlayıcıları Türkçe kalır.
- **Açık kararlar:** dağıtım ve kurulum modeli (dershane başına ayrı sunucu mu, barındırılan hizmet mi), fiyatlandırma ve lisans henüz belirlenmedi.

## Brand Commitments

- Ürün adı: **Öğrenci Takip**. Arayüzde dershanenin kendi adı (`kurum_ayarlari.kurum_adi`) öne çıkar.
- Ses: sade, kısa, resmi olmayan ama ciddi Türkçe; teknik terim kullanılmaz.

## Evidence on Hand

- Uygulama simgeleri: `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`. Çevrimdışı sayfası: `public/cevrimdisi.html`.
- Müşteri, kullanıcı yorumu, kullanım verisi veya basın içeriği yoktur. İleride yapılacak işler bunları uydurmamalıdır.

## Product Principles

1. **Ders başında hız:** Öğretmenin günlük akışı (yoklama, ardından veli bildirimi) en az dokunuşla, telefonda ve tek elle tamamlanır.
2. **Veli bilgisi aynı gün:** Devamsızlık bildirimi yoklamanın doğal devamıdır, ayrı bir iş değildir.
3. **Az ama doğru veri:** Sade tutmak için bilerek eksik bırakılan özellikler vardır (ör. ders programı tablosu yok). Yeni alan eklemeden önce gerçekten gerekip gerekmediği sorulur.
4. **Mahremiyet varsayılandır:** Hassas bilgi yalnızca gereken role, maskeli gösterilir.
5. **Geçmiş korunur:** Dönemler, öğrenciler ve yoklamalar silinmez; arşive alınır veya pasifleştirilir.

## Accessibility & Inclusion

Kullanıcılar için ayrıca belirlenmiş bir özel ihtiyaç yok. Mevcut kurallar geçerli: WCAG AA kontrast, en küçük dokunma alanı 44×44 px, yoklama durumlarının yalnızca renkle değil harfle de ayrılması.
