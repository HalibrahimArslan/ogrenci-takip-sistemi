---
name: component-naming
description: Naming rules for React components, their files and props in this Next.js (App Router) + TypeScript project. Use when creating, renaming or reviewing a component, a component file, a prop, a hook, or a route-local component.
---

# Component naming

This project mixes two languages on purpose. **Code that describes UI building blocks is English. What the user sees is Turkish.** Apply the rules below whenever you add or touch a component.

## What is English, what stays Turkish

| Thing | Language | Example |
| --- | --- | --- |
| Component names, component file names | English | `StudentForm`, `AttendanceForm.tsx` |
| Props, prop types, local component state | English | `title`, `backHref`, `isAdmin`, `onOpened` |
| Hooks and client helpers | English | `useAutoReset`, `isIos()` |
| Icon names, tone/variant values | English | `<Icon name="chevronLeft" />`, `tone="danger"`, `variant="btn-secondary"` |
| Design tokens and Tailwind utilities (`src/app/globals.css`) | English | `text-absent`, `bg-present-soft`, `card`, `field`, `chip` |
| Visible text, `aria-label`, page `metadata.title` | Turkish | `"Yoklamayı kaydet"`, `aria-label="Geri"` |
| Route segments (URL paths), source file and folder names | English, lowercase for URL segments | `app/(app)/students/[id]/guardian` → `/students/12/guardian` |
| Database tables/columns, server actions and `src/lib` data layer | Turkish (existing domain code) | `ogrenciler.okul_no`, `yoklamaKaydet()` |

Keep URL segments and source file/folder names in English. Keep database names and code identifiers (functions, variables, and types) in Turkish. When a component calls a Turkish server action or reads a Turkish row type, map at the boundary instead of leaking Turkish names into props (see `SmsButton`, which takes `recipients: { guardianId, phone }[]` and maps them to the action's `{ veliId, telefon }`).

## Domain glossary

Use these English terms consistently; never mix synonyms.

| Turkish | English | Notes |
| --- | --- | --- |
| Kurum (dershane) | Institution | The tutoring centre that uses the app. |
| Okul | School | The school the **student** attends. Never use for the institution. |
| Öğrenci | Student | |
| Veli | Guardian | Not "Parent": a guardian may be a relative. |
| Öğretmen / Yönetici | Teacher / Admin | Role values stay `ogretmen` / `yonetici` in data. |
| Sınıf | Classroom | `Class` is a reserved word; avoid it. |
| Ders (tanım) | Subject | Matematik, Türkçe… |
| Ders kaydı | Lesson | One taught lesson: date, hour, topic, homework. |
| Ödev | Homework | |
| Yoklama | Attendance | Statuses: present (G), absent (Y), late (GK), excused (İ). |
| Duyuru | Announcement | |
| Bildirim | Notification | Channels: `whatsapp`, `sms`. |

## Components

- **PascalCase noun phrases** describing what it is, not where it is used: `StudentForm`, `ListRow`, `MaskedValue`. Avoid `Comp`, `Wrapper`, `Container`, `Helper`, numbered names.
- Suffixes by role:
  - `…Form` for a `<form>` with an action: `GuardianForm`, `PasswordForm`.
  - `…Page` for a route's default export: `StudentDetailPage`; `…Layout` for `layout.tsx`: `AppLayout`.
  - `…Button` for a single interactive control: `SubmitButton`, `ConfirmButton`, `SmsButton`.
  - `…Notifier`, `…Registrar`, etc. for behaviour-only components: `AbsenceNotifier`, `ServiceWorkerRegistrar`.
- One exported component per file; **file name = component name** (`SubjectForm.tsx` exports `SubjectForm`). Exception: `src/components/ui.tsx` groups tiny stateless primitives (`Card`, `Badge`, `Notice`, `TextField`, `ChipGroup`, `PageHeader`, `ListRow`, `EmptyState`, `Icon`, `StickyActionBar`). Add a primitive there only if it is stateless and under ~30 lines.
- Next.js special files keep their required names (`page.tsx`, `layout.tsx`, `manifest.ts`, `icon.svg`), but their default export gets a real English name (`export default function ClassroomsPage()`), never an anonymous function.

## Where components live

- Shared across routes → `src/components/`.
- Used by one route only → next to that route's `page.tsx` (`app/(app)/attendance/[classId]/AttendanceForm.tsx`). Move it to `src/components/` the second time it is needed.
- Server vs client: a file that needs state, effects, event handlers or browser APIs starts with `'use client'`. Keep client components small and leaf-level; pages and layouts stay Server Components. Do not encode "Client"/"Server" in the name.

## Props

- camelCase English. Booleans read as questions: `isAdmin`, `isSelf`, `isUpdate`, `readOnly`, `multiple`, `opened`, `whatsappEnabled`.
- Event callbacks start with `on`: `onOpened`, `onChange`. Server actions passed as props are called `action`.
- Prefer the standard names used by the primitives: `title`, `subtitle`, `label`, `name`, `hint`, `error`, `options` (`{ label, value }[]`), `selected`, `leading`, `trailing`, `backHref`, `variant`, `tone`.
- Data props are named after the domain entity in English: `student`, `guardian`, `lesson`, `classrooms`, `subjects`, `teachers`, `recipients`.
- Type props inline for small components; name a type `<Component>Props` only when it is exported or reused.

## Hooks and helpers

- Hooks: `useXxx`, English, in the component file until shared, then in `src/hooks/`.
- Pure helpers inside a component file: lowerCamelCase verbs (`isActive`, `statusBadge`).

## Checklist before finishing

1. Every new/renamed component: PascalCase English, file name matches, default exports named.
2. No Turkish identifiers in component signatures; Turkish only in visible strings and the data layer.
3. Terms match the glossary (Institution ≠ School, Guardian, Classroom, Lesson vs Subject).
4. `npx tsc --noEmit` and `npx eslint src` pass.
