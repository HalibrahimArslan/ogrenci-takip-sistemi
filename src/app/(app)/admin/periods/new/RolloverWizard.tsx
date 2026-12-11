'use client';

import { useActionState, useState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { DateField } from '@/components/DateField';
import { rollOverToNewPeriod } from '@/lib/actions/period';
import { periodRolloverSchema } from '@/lib/schemas';
import { Card, FieldError, Notice, Section, StickyActionBar, TextField } from '@/components/ui';

type Classroom = { id: number; name: string; teacher: string | null; suggestedName: string };
type Student = { id: number; name: string; classroomId: number; number: string };

function stringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  return value == null || value === '' ? [] : [String(value)];
}

function stringValue(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return stringValue(value[0]);
  return undefined;
}

/** Period rollover in one page: create the period, copy classrooms, select students, then confirm. */
export function RolloverWizard({ currentName, suggestedStart, suggestedEnd, classrooms, students }: {
  currentName: string;
  suggestedStart: string;
  suggestedEnd: string;
  classrooms: Classroom[];
  students: Student[];
}) {
  const [lastResult, action, pending] = useActionState(rollOverToNewPeriod, undefined);
  const [form, fields] = useServerForm({
    lastResult,
    defaultValue: {
      name: '',
      startDate: suggestedStart,
      endDate: suggestedEnd,
      copyClassroomIds: classrooms.map((c) => String(c.id)),
      leavingStudentIds: [],
      confirmed: false,
    },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: periodRolloverSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  const [copied, setCopied] = useState<Set<number>>(() => new Set(stringArray(fields.copyClassroomIds.initialValue).map(Number)));
  const [leaving, setLeaving] = useState<Set<number>>(() => new Set(stringArray(fields.leavingStudentIds.initialValue).map(Number)));
  const errors = lastResult?.error ?? {};
  const dynamicError = (name: string) => {
    const value = errors[name];
    return Array.isArray(value) ? value[0] : undefined;
  };
  const initialValues = lastResult?.initialValue as Record<string, unknown> | null | undefined;
  const toggle = (set: Set<number>, id: number) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };

  const moving = students.filter((s) => copied.has(s.classroomId) && !leaving.has(s.id)).length;
  const deactivated = students.length - moving;

  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-2" noValidate>
      <Section title="1. Yeni dönem" />
      <Card className="grid gap-4 p-4 md:grid-cols-3 lg:p-5">
        <TextField label="Dönem adı" field={fields.name} placeholder="örn. 2027-2028" maxLength={60} />
        <DateField label="Başlangıç" field={fields.startDate} />
        <DateField label="Bitiş" field={fields.endDate} min={fields.startDate.value} />
      </Card>

      <Section title="2. Kopyalanacak sınıflar" />
      <p className="text-sm text-muted">Sınıf öğretmeni aynı kalır. Adı değiştirebilirsiniz (ör. 7-A → 8-A).</p>
      <Card className="divide-y divide-divider">
        {classrooms.map((c) => {
          const on = copied.has(c.id);
          const name = `name-${c.id}`;
          return (
            <div key={c.id} className="grid items-center gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)]">
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  name={fields.copyClassroomIds.name}
                  form={fields.copyClassroomIds.formId}
                  value={c.id}
                  checked={on}
                  onChange={() => setCopied((s) => toggle(s, c.id))}
                  className="size-5 accent-primary"
                />
                <span>
                  <span className="font-medium">{c.name}</span>
                  <span className="block text-[13px] text-muted">
                    {c.teacher ?? 'Sınıf öğretmeni yok'} · {students.filter((s) => s.classroomId === c.id).length} öğrenci
                  </span>
                </span>
              </label>
              <div>
                <label htmlFor={name} className="sr-only">{c.name} için yeni ad</label>
                <input
                  id={name}
                  name={name}
                  form={form.id}
                  defaultValue={stringValue(initialValues?.[name]) ?? c.suggestedName}
                  disabled={!on}
                  className="field disabled:bg-surface-muted disabled:text-muted"
                  aria-invalid={dynamicError(name) ? true : undefined}
                  aria-describedby={dynamicError(name) ? `${name}-error` : undefined}
                />
                <FieldError id={`${name}-error`}>{dynamicError(name)}</FieldError>
              </div>
            </div>
          );
        })}
      </Card>

      <Section title="3. Ayrılan öğrenciler" />
      <p className="text-sm text-muted">
        Öğrenciler sınıflarıyla birlikte yeni döneme geçer. Ayrılanları işaretleyin; onlar ve sınıfı kopyalanmayanlar pasife alınır.
      </p>
      <Card className="max-h-[28rem] divide-y divide-divider overflow-y-auto">
        {classrooms.map((c) => {
          const list = students.filter((s) => s.classroomId === c.id);
          if (!list.length) return null;
          return (
            <fieldset key={c.id} className="px-4 py-3">
              <legend className="sr-only">{c.name}</legend>
              <div className="mb-1 text-xs font-semibold text-muted">
                {c.name}
                {!copied.has(c.id) ? ' · sınıf kopyalanmıyor, öğrenciler pasife alınacak' : ''}
              </div>
              <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((s) => (
                  <label key={s.id} className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      name={fields.leavingStudentIds.name}
                      form={fields.leavingStudentIds.formId}
                      value={s.id}
                      checked={leaving.has(s.id) || !copied.has(c.id)}
                      disabled={!copied.has(c.id)}
                      onChange={() => setLeaving((set) => toggle(set, s.id))}
                      className="size-4 accent-absent"
                    />
                    <span className="text-muted tabular-nums">{s.number}</span> {s.name}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
      </Card>

      <Section title="4. Özet" />
      <Card className="space-y-3 p-4 lg:p-5">
        <ul className="grid gap-2 text-sm sm:grid-cols-3">
          <li><span className="block text-2xl font-bold tabular-nums">{copied.size}</span> sınıf kopyalanacak</li>
          <li><span className="block text-2xl font-bold text-present tabular-nums">{moving}</span> öğrenci yeni döneme geçecek</li>
          <li><span className="block text-2xl font-bold text-absent tabular-nums">{deactivated}</span> öğrenci pasife alınacak</li>
        </ul>
        <Notice tone="warning">
          &ldquo;{currentName}&rdquo; arşive alınacak; yoklama, ders kaydı ve duyuruları değiştirilemeyecek. Bu işlem geri alınamaz; önce veritabanı dosyasının yedeğini alın.
        </Notice>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
          <input key={fields.confirmed.key} type="checkbox" name={fields.confirmed.name} form={fields.confirmed.formId} defaultChecked={!!fields.confirmed.initialValue} className="size-5 accent-primary" />
          Okudum, yeni döneme geçmek istiyorum.
        </label>
        <FieldError id={fields.confirmed.errorId}>{fields.confirmed.errors?.[0]}</FieldError>
        {form.errors?.[0] ? <FieldError id={form.errorId}>{form.errors[0]}</FieldError> : null}
      </Card>
      <StickyActionBar>
        <button type="submit" className="btn-primary" disabled={pending} aria-busy={pending}>
          {pending ? 'Geçiliyor…' : 'Yeni döneme geç'}
        </button>
      </StickyActionBar>
    </form>
  );
}
