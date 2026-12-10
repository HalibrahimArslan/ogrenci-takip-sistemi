# Öğrenci Takip – proje notları

@AGENTS.md

## Kapsam ve kurallar

- Arayüz metinleri Türkçe, kısa ve sade. Yeni özellik eklerken sade tutmayı önceliklendir.
- **Sunucu yok.** Tüm veriler telefondaki SQLite'ta (`src/db`). Backend veya bulut servisi ekleme.
- **Kurum ≠ okul.** Kurum, uygulamayı kullanan dershanedir (`kurum_ayarlari.kurum_adi`).
  Öğrencinin `okul` alanı, öğrencinin gittiği okuldur.
- SMS, telefonun SMS uygulamasıyla gider (`src/lib/sms.ts`, `expo-sms`); arka planda otomatik gönderim yok.
- TC, adres ve aile durumu yalnızca yöneticiye, maskeli gösterilir (KVKK).
- Şema değişikliğinde `src/db/sema.ts` içinde `user_version` artırıp geçiş yaz; mevcut veriyi koru.

## Tasarım

- Tasarım dokümanı: [docs/TASARIM.md](docs/TASARIM.md)
- Ekran tarifleri ve tasarım sistemi: [docs/EKRANLAR.md](docs/EKRANLAR.md)
- Renk, yazı ve boşluk değerleri yalnızca `src/theme.ts`; ortak bileşenler `src/components/ui.tsx`.

## Skill'ler

- `.claude/skills/mobile-designer` – ekran tasarlarken (akış, durumlar, erişilebilirlik).
- `.claude/skills/impeccable` – arayüz kalitesi, eleştiri ve cilalama (Apache-2.0, bkz. LICENSE / NOTICE).

## Kontroller

```bash
npx tsc --noEmit
npx expo lint
```
