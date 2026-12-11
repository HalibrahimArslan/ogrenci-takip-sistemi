---
name: form-handling
description: How forms are built in this Next.js project with Conform + Zod and Server Actions. Use when creating, changing or reviewing any form, form field, form validation, or the Server Action a form posts to.
---

# Forms: Conform + Zod + Server Actions

Every form uses **Conform** (`@conform-to/react`, `@conform-to/zod/v4`) with a **Zod 4** schema that is shared by the browser and the Server Action. The schema gives instant client-side validation; the server parses the same schema again and adds the rules that need the database.

Reference implementations: `src/components/ClassroomForm.tsx` + `saveClassroom`, and `src/components/SubjectForm.tsx` + `addSubject` (both in `src/lib/actions/institution.ts`).

## Files and names

| What | Where | Language |
| --- | --- | --- |
| Schemas | `src/lib/schemas.ts` (one file; split by domain only when it grows large) | English identifiers: `classroomSchema`, `studentSchema` |
| Server Actions | `src/lib/actions/*.ts` | English identifiers (`saveClassroom`) |
| Form components | `src/components/*Form.tsx` | English (`ClassroomForm`), see `component-naming` |
| Field components | `src/components/ui.tsx` (`TextField`, `TextArea`, `ChipGroup`), `src/components/DateField.tsx`, `src/components/Combobox.tsx` | English |

`schemas.ts` must stay importable from client components: no `server-only`, no `db`, no `session` imports.

## Schema rules

- Field names in forms, schemas, and Server Actions are English and must match (for example `firstName`, `lastName`, `teacherId`).
- Messages are Turkish, short, and say how to fix it: `z.string({ error: 'Sınıf adını girin (örn. 7-A).' })`.
- Conform turns empty inputs into `undefined`, so the "required" message goes in the type's `error`, not in `.min(1)`.
- Numbers, booleans and dates are coerced by `parseWithZod`; use `z.number()`, `z.boolean()`, `z.date()` directly.
- Reuse the existing checks in `src/lib/validation.ts` (`isValidNationalId`, `getNameError`, `getPhoneError`) inside `.refine` / `.superRefine` instead of copying the logic.
- Rules that need the database (unique name, archived period, permissions) stay in the action.

## Server Action pattern

```ts
export async function saveClassroom(id: number | null, _: SubmissionResult<string[]> | undefined, formData: FormData): Promise<SubmissionResult<string[]>> {
  await requireAdmin();                                   // auth first, always
  const submission = parseWithZod(formData, { schema: classroomSchema });
  if (submission.status !== 'success') return submission.reply();
  if (id && !isClassroomActive(id)) return submission.reply({ formErrors: ['Arşivdeki dönemin sınıfları değiştirilemez.'] });
  if (/* duplicate */) return submission.reply({ fieldErrors: { name: ['Bu dönemde bu adla bir sınıf var.'] } });
  // write …
  revalidatePath('/', 'layout');
  redirect('/admin/classes');                                // or: return submission.reply({ resetForm: true })
}
```

- Return type is `SubmissionResult<string[]>`; previous state is `SubmissionResult<string[]> | undefined`.
- Field-specific problems → `fieldErrors`; problems about the whole form → `formErrors`.
- A form that stays on the page after success (e.g. "add another") returns `submission.reply({ resetForm: true })`.
- Do not use custom form state types; Conform keeps typed values itself.

## Form component pattern

```tsx
'use client';
const [lastResult, action] = useActionState(saveClassroom.bind(null, id), undefined);
const [form, fields] = useServerForm({                    // from '@/hooks/useServerForm', not Conform's useForm
  lastResult,
  defaultValue: { name: classroom?.name ?? '' },          // strings, as they would appear in the input
  onValidate: ({ formData }) => parseWithZod(formData, { schema: classroomSchema }),
  shouldValidate: 'onBlur',
  shouldRevalidate: 'onInput',
});
return (
  <form id={form.id} action={action} onSubmit={form.onSubmit} noValidate>
    <TextField label="Sınıf adı" field={fields.name} />
    <ChipGroup label="Sınıf öğretmeni" field={fields.teacherId} options={…} />
    <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
    <SubmitButton>Kaydet</SubmitButton>
  </form>
);
```

- Pass `field={fields.x}` to `TextField`, `TextArea` and `ChipGroup`. They take `name`, `id`, `form`, default value, error and the remount `key` from it, and wire `aria-invalid` / `aria-describedby` to the error. Do not also pass `name` or `error`.
- Always show `form.errors` (whole-form errors) once, above the submit button.
- Use `useServerForm` instead of Conform's `useForm`. React 19 resets a form after its action finishes; on an error reply this hook writes the submitted values back so the user's input survives (password fields are never refilled). Plain `useForm` empties every field when the server rejects the form.
- Show form errors inline (`FieldError`), never as a toast.
- Success feedback is a toast (sonner, `AppToaster` in the app layout), never an inline "Kaydedildi." notice:
  - form stays on the page → `useServerForm({ successMessage: 'Ders eklendi.', … })`;
  - action redirects or only revalidates → `await setFlash('Sınıf kaydedildi.')` (from `src/lib/flash.ts`) right before `redirect()` / at the end.
  - Keep messages generic: the flash cookie is readable in the browser, so no student or guardian names.
- Keep `noValidate`: Conform validates; browser bubbles would duplicate the messages.
- Forms must still work without JavaScript: keep `action={action}` and real `<input>` names; never make submit depend on client state.
- **Dates:** never `<input type="date">`. Use `DateField` from `src/components/DateField.tsx` (Turkish calendar popover, submits `YYYY-MM-DD`): `<DateField label="Başlangıç" field={fields.startDate} min="2026-01-01" max={today} />`. In the schema keep dates as `z.iso.date()` strings (or `z.string().regex(/^\d{4}-\d{2}-\d{2}$/)`) so client and server see the same value.
- **Searchable choice from a long list** (schools, and anything with more than ~8 options): use `Combobox` from `src/components/Combobox.tsx`, never a `<select>` or a long `ChipGroup`. For "pick one or add a new one", pass `createName`: the form then submits either the chosen id under `field` or the typed text under `createName`. Validate "one of the two" in the schema with `superRefine`, and in the action reuse an existing row with the same `searchKey` (`src/lib/text.ts`) before inserting. Reference: `StudentForm` + `saveStudent` + `studentSchema`.
- For another custom control that is not a native input, follow `DateField`: keep the value in a hidden input with the field name and dispatch `input` and `change` events on it when it changes, so Conform validates.

## Checks

`npm run typecheck`, `npm run lint`, then try in the browser: submit empty (client message), submit a value the server rejects (server message, typed value kept), submit valid.
