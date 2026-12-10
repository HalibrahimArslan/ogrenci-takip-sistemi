# Öğrenci Takip – proje notları

@AGENTS.md

## Kapsam ve kurallar

- Next.js (App Router, TypeScript, Tailwind v4) **monolith**: ayrı backend yok, yazma işlemleri Server Actions (`src/lib/actions`).
- Veritabanı sunucudaki tek SQLite dosyası (`node:sqlite`, `src/lib/db.ts`). Şema değişikliği = `GOCLER` listesine yeni adım; mevcut veriyi koru.
- Mobil (React Native/Expo) uygulama kaldırıldı; yeniden ekleme. Uygulama responsive + PWA.
- **Kurum ≠ okul.** Kurum, uygulamayı kullanan dershanedir (`kurum_ayarlari.kurum_adi`). Öğrencinin `okul` alanı gittiği okuldur.
- Veli bildirimi: WhatsApp Cloud API (`src/lib/whatsapp.ts`, onaylı şablonlar), ayarlı değilse `sms:` bağlantısı. Gizli anahtarlar yalnızca `.env.local`.
- Her Server Action önce `kullaniciGerekli()` / `yoneticiGerekli()` ile yetki kontrol eder. Öğretmen yalnızca kendi sınıflarını görür.
- TC, adres ve aile durumu yalnızca yöneticiye, maskeli gösterilir (KVKK).
- Arayüz metinleri Türkçe ve sade. URL segmentleri ve kaynak dosya/klasör adları İngilizce; veritabanı ve kod tanımlayıcıları Türkçe kalır.
- Sayfalar her istekte çalışır (`app/layout.tsx` içinde `connection()`); veritabanını derleme sırasında okumaya çalışma.

## Adlandırma

- Bileşenler, dosyaları, prop'lar, ikon ve ton adları **İngilizce**: [.claude/skills/component-naming](.claude/skills/component-naming/SKILL.md).
- Veri katmanı tanımlayıcıları (`src/lib`, tablolar, server actions) Türkçe kalır; dosya/klasör adları İngilizce olur. Bileşen sınırında eşle.

## Tasarım

- Tasarım dokümanı: [docs/TASARIM.md](docs/TASARIM.md)
- Ekranlar ve tasarım sistemi: [docs/EKRANLAR.md](docs/EKRANLAR.md)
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
