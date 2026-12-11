# Okul yönetimi ekranı – kısa tasarım

Tarih: 2026-12-11 · Durum: onaylandı

## Amaç

Öğrenci formundan herkes yeni okul ekleyebildiği için zamanla yazım hataları ve aynı okulun birden çok kaydı
birikir. Yönetici bunları tek yerden temizleyebilmeli: adı düzeltmek, iki kaydı birleştirmek, kullanılmayanı silmek.

- Hedef dışı: buradan yeni okul eklemek (öğrenci formunda kalır), okula adres/ilçe gibi yeni alanlar.
- Başarısızlık sayılır: bir öğrencinin (pasif ya da arşivdeki dahil) okul bilgisinin sessizce kaybolması.

## Yaklaşımlar

1. **Ayrı yönetim sayfası `/admin/schools` (seçildi).** Dersler sayfasıyla aynı düzen; Kurum menüsüne bir satır.
2. Öğrenci formundaki kutuya düzenle/birleştir eklemek: form karmaşıklaşır, yalnızca yöneticiye özgü işler
   her öğrenci kaydında görünür.
3. Otomatik birleştirme (benzer adları kendisi eşleştirme): "Atatürk OO" ile "Atatürk Ortaokulu" arama anahtarı
   farklı; yanlış eşleşme riski yüksek, karar yine insanda olmalı.

## Tasarım

- Sayfa: `src/app/(app)/admin/schools/page.tsx`, `requireAdmin()`. Liste ada göre sıralı; her satırda ad ve
  **tüm** öğrenci sayısı (aktif + pasif). Kurum menüsüne "Okullar" satırı.
- **Ad düzeltme:** `tidyName` + `capitalizeWords`, en az 3 en fazla 100 karakter. Yeni adın arama anahtarı
  başka bir okulunkiyle aynıysa kaydedilmez; alan hatası: "Bu ad X ile aynı. Birleştirmeyi kullanın."
- **Birleştirme:** hedef okul Combobox ile seçilir (kendisi hariç). Tek işlemde (`withTransaction`) tüm
  `students.school_id` hedefe taşınır, kaynak silinir. Onay penceresi geri alınamayacağını söyler.
- **Silme:** yalnızca hiçbir öğrenciye bağlı olmayan okulda görünür; sunucu yine de kontrol eder.
- Server Actions `src/lib/actions/school.ts`; formlar Conform + Zod (`src/lib/schemas.ts`).
- Şema değişikliği yok.

## Uygulayıcıya kalan

Düzenle/birleştir formlarının satır içinde mi açılır pencerede mi açılacağı; mevcut bileşenlere (`ConfirmButton`,
`Combobox`, `ListRow`) en uygun olanı seçilir. Telefonda tek sütun.
