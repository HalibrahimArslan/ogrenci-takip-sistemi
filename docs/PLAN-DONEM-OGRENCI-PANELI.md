# Plan: Dönem mantığı ve öğrenci durum paneli

Tarih: 10 Aralık 2026. Durum: uygulanıyor.

## 1. Araştırma özeti

Benzer uygulamalara bakıldı: MEB e-Okul (eğitim-öğretim yılı → 1./2. dönem, sınıf atlatma), Fedena
(akademik yıl + yıllık "batch", batch transfer, mezun etme), openSIS ve PowerSchool (yıl → dönem,
geri alınamayan "rollover"), Google Classroom (arşivlenen sınıf salt okunur, geri yüklenebilir) ve
dershane/kurs yazılımları (her grup kendi başlangıç–bitiş tarihli program: LGS hazırlık, yaz kursu).

Ortak noktalar:

- Sınıf **döneme bağlıdır**; yeni dönemde sınıflar yeniden oluşturulur (çoğunlukla öncekinden kopyalanır).
- Aynı anda **tek aktif dönem** vardır; geçmiş dönemler silinmez, **salt okunur** arşive geçer.
- Yoklama, ders kaydı ve duyurular sınıf üzerinden döneme bağlanır; devam oranı dönem içinde hesaplanır.
- Yeni döneme geçiş bir **sihirbazla** yapılır: dönemi oluştur → sınıfları kopyala → öğrencileri aktar
  (ayrılanları işaretle) → onayla. Geri alınamadığı için öncesinde yedek önerilir.
- Dershanelerde "dönem" çoğu zaman okul yarıyılı değil, adı ve tarihleri olan bir programdır
  ("2026-2027 LGS Hazırlık", "Yaz Kursu 2027").

Kaynaklar: Fedena ve openSIS yardım sayfaları, PowerSchool yıl sonu dokümanı, Google Classroom
yardım sayfası, MEB DYK yönergesi, bir dershane takip programı tanıtımı.

## 2. Kararlar (sade tutmak için)

| Konu | Karar |
| --- | --- |
| Dönem | Ad + başlangıç + bitiş tarihi. Örnek: "2026-2027", "Yaz Kursu 2027" |
| Aktif dönem | Aynı anda tek bir aktif dönem. Uygulamanın tüm günlük ekranları aktif dönemle çalışır |
| Geçmiş dönem | Arşiv: görüntülenebilir, değiştirilemez (yoklama, ders kaydı, sınıf, duyuru yazılamaz) |
| Sınıf | Döneme bağlı. Yeni dönemde öncekinden kopyalanır, adı değiştirilebilir (7-A → 8-A) |
| Öğrenci | Kişi bilgisi ve velileri dönemden bağımsız. Hangi dönemde hangi sınıfta olduğu **sınıf kaydı** tablosunda tutulur |
| Geçiş | Sihirbaz: yeni dönem bilgileri → kopyalanacak sınıflar ve yeni adları → öğrenciler (varsayılan: sınıfıyla birlikte geçer, ayrılanlar işaretlenir ve pasife alınır) → onay |
| Mevcut veri | İlk kurulumda/güncellemede mevcut her şey "Mevcut dönem" adlı aktif bir döneme bağlanır; yönetici adını ve tarihlerini düzenler |

## 3. Veri modeli değişiklikleri (geçiş adımı 2)

```
donemler(id, ad, baslangic, bitis, durum CHECK(durum IN ('aktif','arsiv')), olusturma)
siniflar      + donem_id  (NOT NULL; ad dönem içinde benzersiz: UNIQUE(donem_id, ad))
               + kopya_kaynagi_id (önceki dönemdeki sınıf, isteğe bağlı)
sinif_kayitlari(ogrenci_id, sinif_id, baslangic, bitis, ayrilma_nedeni, PRIMARY KEY(ogrenci_id, sinif_id))
duyurular     + donem_id
```

- `ogrenciler.sinif_id` aktif dönemdeki sınıfı gösterir (hızlı sorgu için); geçmiş için `sinif_kayitlari`.
- Yoklama ve ders kayıtları sınıf üzerinden döneme bağlıdır; ek sütun gerekmez.
- Yazma işlemleri, hedef sınıfın dönemi arşivdeyse reddedilir (sunucu tarafında tek yardımcı fonksiyon).

## 4. Ekranlar

1. **Kurum → Dönemler** (`/kurum/donemler`): dönem listesi (aktif rozeti, tarih aralığı, sınıf ve öğrenci sayısı),
   aktif dönemin adını/tarihlerini düzenleme, "Yeni döneme geç" düğmesi, arşiv dönemine tıklayınca özet.
2. **Yeni döneme geçiş sihirbazı** (`/kurum/donemler/yeni`): tek sayfada üç adım; onaydan önce özet
   ("3 sınıf kopyalanacak, 42 öğrenci aktarılacak, 2 öğrenci ayrılıyor") ve yedek uyarısı.
3. **Arşiv dönem görünümü** (`/kurum/donemler/[id]`): sınıflar, öğrenci sayıları, devam oranları, salt okunur.
4. **Öğrenci durum paneli** (yönetici, `/kurum/ogrenci-durumu`):
   - Filtreler: dönem (varsayılan aktif), sınıf, durum (aktif/pasif), devamsızlık eşiği (ör. 5+ gün, devam < %90), arama.
   - Tablo: öğrenci, sınıf, G / Y / GK / İ sayıları, **devam oranı**, son devamsızlık tarihi,
     bildirim durumu (son devamsızlıkta veliye ulaşıldı mı), velisi var mı. Sütun başlığına tıklayarak sıralama.
   - Üstte özet: toplam öğrenci, ortalama devam oranı, riskli öğrenci sayısı (10+ gün devamsız).
   - Satırdan öğrenci detayına geçiş; filtrelenmiş listeyi **CSV olarak indirme**.
   - Telefonda tablo yerine kart listesi.
5. Üst kısımda (panel ve menü) **aktif dönem adı** görünür.

## 5. İş bölümü

| İş | Kim |
| --- | --- |
| Veri modeli ve geçiş adımı, dönem kısıtı (arşivde yazma yok), mevcut sorguların döneme göre filtrelenmesi | Ana oturum |
| Dönemler ekranı ve geçiş sihirbazı | Ana oturum |
| Öğrenci durum paneli (sorgular + sayfa + CSV) | Alt ajan, ayrı çalışma kopyasında; sonra birleştirilir |
| Test (tarayıcıda baştan sona), dokümanlar, push | Ana oturum |

## 6. Kabul ölçütleri

- Mevcut veriler kaybolmadan "Mevcut dönem"e bağlanır.
- Yeni döneme geçişten sonra: eski sınıflar arşivde görünür ve değiştirilemez; yeni sınıflarda öğrenciler hazırdır;
  ayrılan öğrenciler pasiftir; yoklama ekranı yalnızca aktif dönemin sınıflarını gösterir.
- Öğrenci durum panelinde devam oranları elle hesaplananla tutar; filtreler URL'de saklanır (paylaşılabilir);
  CSV Excel'de Türkçe karakterlerle düzgün açılır.
- Tip kontrolü, lint ve derleme temiz; mobil, tablet ve masaüstünde denenmiş.
