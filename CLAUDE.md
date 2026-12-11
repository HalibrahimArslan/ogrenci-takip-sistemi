# Öğrenci Takip – proje notları

@AGENTS.md

## Kapsam ve kurallar

- Next.js (App Router, TypeScript, Tailwind v4) **monolith**: ayrı backend yok, yazma işlemleri Server Actions (`src/lib/actions`).
- Veritabanı sunucudaki tek SQLite dosyası (`node:sqlite`, `src/lib/db.ts`). Şema değişikliği = `MIGRATIONS` listesine yeni adım; mevcut veriyi koru.
- Mobil (React Native/Expo) uygulama kaldırıldı; yeniden ekleme. Uygulama responsive + PWA.
- **Kurum ≠ okul.** Kurum, uygulamayı kullanan dershanedir (`institution_settings.institution_name`). Öğrencinin `school` alanı gittiği okuldur.
- Veli bildirimi: WhatsApp Cloud API (`src/lib/whatsapp.ts`, onaylı şablonlar), ayarlı değilse `sms:` bağlantısı. WhatsApp bilgileri (erişim anahtarı, kimlikler, şablon adları) yöneticinin `/admin/whatsapp` ekranından veritabanına (`whatsapp_settings`) girilir; env'den okunmaz. Erişim anahtarı istemciye asla gönderilmez, yalnızca maskeli (son 4 karakter) gösterilir; boş bırakılırsa kayıtlı değer korunur.
- Her Server Action önce `requireUser()` / `requireAdmin()` ile yetki kontrol eder. Öğretmen yalnızca kendi sınıflarını görür.
- TC, adres ve aile durumu yalnızca yöneticiye, maskeli gösterilir (KVKK).
- Arayüz metinleri Türkçe ve sade. Tüm kod, dosya, veritabanı ve URL adları İngilizce; yalnızca kullanıcıya görünen metin Türkçe.
- Sayfalar her istekte çalışır (`app/layout.tsx` içinde `connection()`); veritabanını derleme sırasında okumaya çalışma.

## Adlandırma

- Bileşenler, dosyaları, prop'lar, ikon ve ton adları **İngilizce**: [.claude/skills/component-naming](.claude/skills/component-naming/SKILL.md).

## Tasarım

- Tasarım dokümanı: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Ekranlar ve tasarım sistemi: [docs/SCREENS.md](docs/SCREENS.md)
- WhatsApp kurulumu: [docs/WHATSAPP.md](docs/WHATSAPP.md)
- Renk ve köşe değerleri yalnızca `src/app/globals.css` (`@theme`, `@utility`); ortak bileşenler `src/components/ui.tsx`.

## Skill'ler

- `component-naming` – bileşen adlandırma kuralları (zorunlu).
- `form-handling` – formlar Conform + Zod + Server Actions ile yazılır (zorunlu).
- `mobile-designer` – telefon öncelikli ekran tasarımı.
- `impeccable`, `web-design-guidelines` – arayüz kalitesi ve erişilebilirlik incelemesi.
- `vercel-react-best-practices`, `vercel-composition-patterns` – React/Next.js performans ve bileşen yapısı.
- `typescript-advanced-types` – tip tasarımı.

## Kontroller

```bash
npm run typecheck
npm run lint
npm run build
```
