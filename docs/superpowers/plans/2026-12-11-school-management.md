# Okul yönetimi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Yöneticinin okulları listeleyip adını düzeltebildiği, iki okulu birleştirebildiği ve kullanılmayanı silebildiği `/admin/schools` ekranı.

**Architecture:** Liste sayfası `/admin/schools` (Dersler sayfası düzeninde), her satırdan okul detay sayfası `/admin/schools/[id]` (ad düzeltme formu, birleştirme formu, silme). Yazma işlemleri `src/lib/actions/school.ts` içinde Server Actions; şema değişikliği yok.

**Tech Stack:** Next.js 16 App Router, TypeScript, Tailwind v4, `node:sqlite`, Conform + Zod.

**Spec:** `docs/superpowers/specs/2026-12-11-school-management-design.md`

## Global Constraints

- Her Server Action önce `requireAdmin()`.
- Arayüz metinleri Türkçe ve sade; kod, dosya, URL adları İngilizce (`component-naming` skill'i).
- Formlar Conform + Zod + Server Actions (`form-handling` skill'i).
- Renk ve köşe değerleri yalnızca `globals.css`; ortak bileşenler `src/components/ui.tsx`.
- Projede test altyapısı yok: her görev `npm run typecheck` ve `npm run lint` ile, son görev ayrıca `npm run build` ve tarayıcıda baştan sona denemeyle doğrulanır. Test altyapısı bu iş için eklenmez.

## Review Focus

1. Pasif ya da arşiv dönemindeki öğrencisi olan okul: sayı ve silme kontrolü **tüm** öğrencileri saymalı (`listSchools()` yalnızca aktifleri sayıyor; onu kullanma). → Task 1 doğrulaması.
2. Ad yalnızca harf/boşluk farkıyla değiştiriliyor ("atatürk ortaokulu" → "Atatürk Ortaokulu"): aynı okulun kendi arama anahtarı çakışma sayılmamalı. → Task 1 doğrulaması.
3. Okulu kendisiyle birleştirme ya da silinmiş hedef: sunucu reddetmeli. → Task 1.
4. Birleştirme sırasında hata: öğrenciler yarı taşınmış kalmamalı (`withTransaction`). → Task 1.
5. Silme düğmesi gizli olsa da öğrencisi olan okul için doğrudan çağrılan `deleteSchool` hiçbir şey silmemeli. → Task 1.

---

### Task 1: Sorgular, şemalar ve Server Actions

**Files:**
- Modify: `src/lib/queries.ts` (listSchools'un yanına)
- Modify: `src/lib/schemas.ts` (studentSchema'nın yanına)
- Create: `src/lib/actions/school.ts`

**Interfaces:**
- Produces:
  - `listSchoolsWithAllStudents(): { id: number; name: string; studentCount: number }[]` – ada göre (`COLLATE NOCASE`), sayı aktif+pasif tüm öğrenciler.
  - `school(id: number): { id: number; name: string; studentCount: number } | undefined`
  - `schoolRenameSchema` = `z.object({ name })`: trim, min 3 "Okul adı en az 3 harf olmalı.", max 100 "Okul adı en fazla 100 karakter olabilir."
  - `schoolMergeSchema` = `z.object({ targetId: z.number().int().positive() })`, hata "Birleştirilecek okulu seçin."
  - `renameSchool(id: number, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>>`
  - `mergeSchool(id: number, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>>` – başarıda `redirect('/admin/schools/' + targetId)`.
  - `deleteSchool(id: number): Promise<void>` – başarıda `redirect('/admin/schools')`.

- [ ] **Step 1:** Sorguları ve şemaları ekle.
- [ ] **Step 2:** `renameSchool`: ad `capitalizeWords` ile düzenlenir, anahtar `searchKey`. `SELECT name FROM schools WHERE search_key = ? AND id != ?` bulunursa `fieldErrors.name = ['Bu ad “X” ile aynı. Birleştirmeyi kullanın.']`. Değilse `UPDATE schools SET name, search_key`. Okul yoksa `formErrors: ['Okul bulunamadı.']`. `revalidatePath('/', 'layout')`.
- [ ] **Step 3:** `mergeSchool`: `targetId === id` ya da hedef/kaynak yoksa `fieldErrors.targetId`. `withTransaction` içinde `UPDATE students SET school_id = target WHERE school_id = id` ve `DELETE FROM schools WHERE id = ?`. Revalidate, redirect.
- [ ] **Step 4:** `deleteSchool`: herhangi bir öğrenci (`is_active` bakmadan) bağlıysa hiçbir şey yapmadan döner; değilse siler, revalidate, redirect.
- [ ] **Step 5:** `npm run typecheck && npm run lint` – çıktı hatasız.
- [ ] **Step 6:** Review Focus 1'i veritabanında doğrula: `sqlite3 data/<db> "SELECT COUNT(*) FROM students WHERE school_id = 1"` sonucu, sorgunun o okul için verdiği `studentCount` ile aynı olmalı (pasifler dahil). Review Focus 2–5 Task 3'teki tarayıcı denemesinde sınanır.
- [ ] **Step 7:** Commit: `git commit -m "Okul ad düzeltme, birleştirme ve silme işlemleri"`

### Task 2: Liste ve detay sayfaları, menü satırı

**Files:**
- Create: `src/app/(app)/admin/schools/page.tsx`
- Create: `src/app/(app)/admin/schools/[id]/page.tsx`
- Create: `src/components/SchoolRenameForm.tsx`, `src/components/SchoolMergeForm.tsx` (client, Conform)
- Modify: `src/app/(app)/admin/page.tsx` (MENU'ye `{ href: '/admin/schools', title: 'Okullar', subtitle: 'Okul adlarını düzelt, birleştir', icon: 'building' }`, Sınıflar'ın altına)
- Modify: `docs/SCREENS.md` (Kurum bölümüne Okullar ekranı)

**Interfaces:**
- Consumes: Task 1'in tümü.
- Produces: `SchoolRenameForm({ schoolId: number; name: string })`, `SchoolMergeForm({ schoolId: number; options: ComboboxOption[] })`.

- [ ] **Step 1:** Liste sayfası: `PageHeader title="Okullar" subtitle="Öğrenci formunda seçilen okullar" backHref="/admin"`; `Section` başlığı `Okullar (n)`; her okul `ListRow href={/admin/schools/id}`, subtitle `n öğrenci` ya da "Öğrencisi yok". Boşsa `EmptyState message="Henüz okul yok. Okullar öğrenci eklerken oluşur."`.
- [ ] **Step 2:** Detay sayfası: `notFound()` okul yoksa. Bölümler: "Adı" (`SchoolRenameForm`), "Başka bir okulla birleştir" (açıklama: "Bu okulun n öğrencisi seçtiğiniz okula taşınır ve bu kayıt silinir. Geri alınamaz."; `SchoolMergeForm`, seçenekler kendisi hariç, `hint` = öğrenci sayısı), öğrencisi yoksa `ConfirmButton action={deleteSchool.bind(null, id)} question="X silinsin mi?"`.
- [ ] **Step 3:** `SchoolMergeForm`, gönderimden önce `window.confirm('Öğrenciler “hedef” okuluna taşınacak ve “kaynak” silinecek. Geri alınamaz. Devam edilsin mi?')` ister; `Combobox` `createName` olmadan.
- [ ] **Step 4:** `npm run typecheck && npm run lint` hatasız.
- [ ] **Step 5:** Commit: `git commit -m "Okullar ekranı: liste, ad düzeltme, birleştirme"`

### Task 3: Baştan sona deneme

- [ ] **Step 1:** `npm run build` hatasız.
- [ ] **Step 2:** Tarayıcıda (masaüstü ve 390px genişlik): demo verisinde öğrenci formundan "Ataturk OO" adlı yeni okul ekle → Okullar listesinde görünür → adını "atatürk oo" yap (kendi anahtarı, kabul) → "Atatürk Ortaokulu" yap (çakışma uyarısı) → Atatürk Ortaokulu ile birleştir (öğrenci taşındı, kayıt silindi) → öğrencisi olmayan bir okulu sil. Pasif bir öğrencinin okulunda "Sil" görünmediğini kontrol et.
- [ ] **Step 3:** Bulunan sorunları düzelt, commit.
