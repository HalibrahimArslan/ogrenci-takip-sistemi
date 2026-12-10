'use client';

import { startTransition, useActionState, useState } from 'react';
import { Card, FieldError, Notice, Section, StickyActionBar, TextField } from '@/components/ui';
import { yeniDonemeGec } from '@/lib/actions/period';

type Classroom = { id: number; name: string; teacher: string | null; suggestedName: string };
type Student = { id: number; name: string; classroomId: number; number: string };

/**
 * Period rollover in one page: 1) new period details, 2) classes to copy and their new names,
 * 3) students (follow their class by default; tick the ones leaving), 4) summary and confirmation.
 */
export function RolloverWizard({ currentName, suggestedStart, suggestedEnd, classrooms, students }: {
  currentName: string;
  suggestedStart: string;
  suggestedEnd: string;
  classrooms: Classroom[];
  students: Student[];
}) {
  const [state, action, pending] = useActionState(yeniDonemeGec, {});
  const errors = state.hatalar ?? {};
  const [copied, setCopied] = useState<Set<number>>(() =>
    state.degerler?.kopya ? new Set(state.degerler.kopya.split(',').filter(Boolean).map(Number)) : new Set(classrooms.map((c) => c.id)),
  );
  const [leaving, setLeaving] = useState<Set<number>>(() => new Set((state.degerler?.ayril ?? '').split(',').filter(Boolean).map(Number)));
  const toggle = (set: Set<number>, id: number) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };

  const moving = students.filter((s) => copied.has(s.classroomId) && !leaving.has(s.id)).length;
  const deactivated = students.length - moving;

  return (
    <form
      className="space-y-2"
      noValidate
      // Submitted manually so React does not reset the form: checkbox choices must survive a validation error.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <Section title="1. Yeni dönem" />
      <Card className="grid gap-4 p-4 md:grid-cols-3 lg:p-5">
        <TextField label="Dönem adı" name="ad" defaultValue={state.degerler?.ad} error={errors.ad} placeholder="2027-2028" maxLength={60} />
        <TextField label="Başlangıç" name="baslangic" type="date" defaultValue={state.degerler?.baslangic ?? suggestedStart} error={errors.baslangic} />
        <TextField label="Bitiş" name="bitis" type="date" defaultValue={state.degerler?.bitis ?? suggestedEnd} error={errors.bitis} />
      </Card>

      <Section title="2. Kopyalanacak sınıflar" />
      <p className="text-sm text-muted">Sınıf öğretmeni aynı kalır. Adı değiştirebilirsiniz (ör. 7-A → 8-A).</p>
      <Card className="divide-y divide-divider">
        {classrooms.map((c) => {
          const on = copied.has(c.id);
          return (
            <div key={c.id} className="grid items-center gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)]">
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" name="kopya" value={c.id} checked={on} onChange={() => setCopied((s) => toggle(s, c.id))} className="size-5 accent-primary" />
                <span>
                  <span className="font-medium">{c.name}</span>
                  <span className="block text-[13px] text-muted">
                    {c.teacher ?? 'Sınıf öğretmeni yok'} · {students.filter((s) => s.classroomId === c.id).length} öğrenci
                  </span>
                </span>
              </label>
              <div>
                <label htmlFor={`ad-${c.id}`} className="sr-only">
                  {c.name} için yeni ad
                </label>
                <input
                  id={`ad-${c.id}`}
                  name={`ad-${c.id}`}
                  defaultValue={state.degerler?.[`ad-${c.id}`] ?? c.suggestedName}
                  disabled={!on}
                  className="field disabled:bg-surface-muted disabled:text-muted"
                  aria-invalid={errors[`ad-${c.id}`] ? true : undefined}
                />
                <FieldError>{errors[`ad-${c.id}`]}</FieldError>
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
                      name="ayril"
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
          <li>
            <span className="block text-2xl font-bold tabular-nums">{copied.size}</span> sınıf kopyalanacak
          </li>
          <li>
            <span className="block text-2xl font-bold text-present tabular-nums">{moving}</span> öğrenci yeni döneme geçecek
          </li>
          <li>
            <span className="block text-2xl font-bold text-absent tabular-nums">{deactivated}</span> öğrenci pasife alınacak
          </li>
        </ul>
        <Notice tone="warning">
          &ldquo;{currentName}&rdquo; arşive alınacak; yoklama, ders kaydı ve duyuruları değiştirilemeyecek. Bu işlem geri alınamaz; önce veritabanı dosyasının yedeğini alın.
        </Notice>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
          <input type="checkbox" name="onay" className="size-5 accent-primary" />
          Okudum, yeni döneme geçmek istiyorum.
        </label>
        <FieldError>{errors.onay}</FieldError>
      </Card>
      {Object.keys(errors).length ? <Notice tone="danger">Formda düzeltilmesi gereken alanlar var.</Notice> : null}
      <StickyActionBar>
        <button type="submit" className="btn-primary" disabled={pending} aria-busy={pending}>
          {pending ? 'Geçiliyor…' : 'Yeni döneme geç'}
        </button>
      </StickyActionBar>
    </form>
  );
}
