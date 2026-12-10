---
name: form-handling
description: How forms are built in this Next.js project with Conform + Zod and Server Actions. Use when creating, changing or reviewing any form, form field, form validation, or the Server Action a form posts to.
---

# Forms: Conform + Zod + Server Actions

Every form uses **Conform** (`@conform-to/react`, `@conform-to/zod/v4`) with a **Zod 4** schema that is shared by the browser and the Server Action. The schema gives instant client-side validation; the server parses the same schema again and adds the rules that need the database.

Reference implementations: `src/components/ClassroomForm.tsx` + `sinifKaydet`, and `src/components/SubjectForm.tsx` + `dersEkle` (both in `src/lib/actions/institution.ts`).

## Files and names

| What | Where | Language |
| --- | --- | --- |
| Schemas | `src/lib/schemas.ts` (one file; split by domain only when it grows large) | Turkish identifiers: `sinifSemasi`, `ogrenciSemasi` |
| Server Actions | `src/lib/actions/*.ts` | Turkish identifiers (`sinifKaydet`) |
| Form components | `src/components/*Form.tsx` | English (`ClassroomForm`), see `component-naming` |
| Field components | `src/components/ui.tsx` (`TextField`, `TextArea`, `ChipGroup`), `src/components/DateField.tsx` | English |

`schemas.ts` must stay importable from client components: no `server-only`, no `db`, no `session` imports.

## Schema rules

- Field names are the form `name`s (Turkish, as today: `ad`, `soyad`, `ogretmen`).
- Messages are Turkish, short, and say how to fix it: `z.string({ error: 'Sınıf adını girin (örn. 7-A).' })`.
- Conform turns empty inputs into `undefined`, so the "required" message goes in the type's `error`, not in `.min(1)`.
- Numbers, booleans and dates are coerced by `parseWithZod`; use `z.number()`, `z.boolean()`, `z.date()` directly.
- Reuse the existing checks in `src/lib/validation.ts` (`tcGecerliMi`, `adHatasi`, `telefonHatasi`) inside `.refine` / `.superRefine` instead of copying the logic.
- Rules that need the database (unique name, archived period, permissions) stay in the action.

## Server Action pattern

```ts
export async function sinifKaydet(id: number | null, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await yoneticiGerekli();                                   // auth first, always
  const sonuc = parseWithZod(f, { schema: sinifSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  if (id && !aktifSinifMi(id)) return sonuc.reply({ formErrors: ['Arşivdeki dönemin sınıfları değiştirilemez.'] });
  if (/* duplicate */) return sonuc.reply({ fieldErrors: { ad: ['Bu dönemde bu adla bir sınıf var.'] } });
  // write …
  revalidatePath('/', 'layout');
  redirect('/admin/classes');                                // or: return sonuc.reply({ resetForm: true })
}
```

- Return type is `SubmissionResult<string[]>`; previous state is `SubmissionResult<string[]> | undefined`.
- Field-specific problems → `fieldErrors`; problems about the whole form → `formErrors`.
- A form that stays on the page after success (e.g. "add another") returns `sonuc.reply({ resetForm: true })`.
- Do not return `FormDurumu` / `degerler` from migrated actions; Conform keeps the typed values itself.

## Form component pattern

```tsx
'use client';
const [lastResult, action] = useActionState(sinifKaydet.bind(null, id), undefined);
const [form, fields] = useForm({
  lastResult,
  defaultValue: { ad: classroom?.ad ?? '' },          // strings, as they would appear in the input
  onValidate: ({ formData }) => parseWithZod(formData, { schema: sinifSemasi }),
  shouldValidate: 'onBlur',
  shouldRevalidate: 'onInput',
});
return (
  <form id={form.id} action={action} onSubmit={form.onSubmit} noValidate>
    <TextField label="Sınıf adı" field={fields.ad} />
    <ChipGroup label="Sınıf öğretmeni" field={fields.ogretmen} options={…} />
    <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
    <SubmitButton>Kaydet</SubmitButton>
  </form>
);
```

- Pass `field={fields.x}` to `TextField`, `TextArea` and `ChipGroup`. They take `name`, `id`, `form`, default value, error and the remount `key` from it, and wire `aria-invalid` / `aria-describedby` to the error. Do not also pass `name` or `error`.
- Always show `form.errors` (whole-form errors) once, above the submit button.
- Keep `noValidate`: Conform validates; browser bubbles would duplicate the messages.
- Forms must still work without JavaScript: keep `action={action}` and real `<input>` names; never make submit depend on client state.
- **Dates:** never `<input type="date">`. Use `DateField` from `src/components/DateField.tsx` (Turkish calendar popover, submits `YYYY-MM-DD`): `<DateField label="Başlangıç" field={fields.baslangic} min="2026-01-01" max={today} />`. In the schema keep dates as `z.iso.date()` strings (or `z.string().regex(/^\d{4}-\d{2}-\d{2}$/)`) so client and server see the same value.
- For another custom control that is not a native input, follow `DateField`: keep the value in a hidden input with the field name and dispatch `input` and `change` events on it when it changes, so Conform validates.

## Checks

`npm run typecheck`, `npm run lint`, then try in the browser: submit empty (client message), submit a value the server rejects (server message, typed value kept), submit valid.
