'use client';

import { useActionState, useState } from 'react';
import { SubmitButton } from '@/components/SubmitButton';
import { StickyActionBar, Notice, Card } from '@/components/ui';
import { yoklamaKaydet } from '@/lib/actions/attendance';
import { DURUMLAR, DURUM_BILGI, type Durum } from '@/lib/types';

const RENK: Record<Durum, string> = {
  G: 'has-checked:bg-present',
  Y: 'has-checked:bg-absent',
  GK: 'has-checked:bg-late',
  I: 'has-checked:bg-excused',
};
const YAZI: Record<Durum, string> = { G: 'text-present', Y: 'text-absent', GK: 'text-late', I: 'text-excused' };

type ListRow = { id: number; no: string; ad: string; durum: Durum };

/** Tek elle hızlı yoklama: her satırda G / Y / GK / İ, altta tek kaydet butonu. */
export function AttendanceForm({ classroomId, date, students, isUpdate }: { classroomId: number; date: string; students: ListRow[]; isUpdate: boolean }) {
  const [d, eylem] = useActionState(yoklamaKaydet.bind(null, classroomId, date), {});
  const [durumlar, setDurumlar] = useState<Record<number, Durum>>(() => Object.fromEntries(students.map((o) => [o.id, o.durum])));
  const sayi = DURUMLAR.map((x) => [x, Object.values(durumlar).filter((v) => v === x).length] as const);

  return (
    <form action={eylem}>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold">
        <span className="text-gray-700">{students.length} öğrenci</span>
        {sayi.map(([x, n]) => (
          <span key={x} className={YAZI[x]}>
            {n} {DURUM_BILGI[x].kisa}
          </span>
        ))}
        <button type="button" className="btn-text ml-auto" onClick={() => setDurumlar(Object.fromEntries(students.map((o) => [o.id, 'G' as Durum])))}>
          Tümü geldi
        </button>
      </div>
      <Card className="overflow-hidden">
        {students.map((o) => {
          const secili = durumlar[o.id];
          return (
            <fieldset key={o.id} className={`flex min-h-15 items-center gap-3 border-b border-divider px-4 py-2 last:border-b-0 md:px-5 ${secili === 'Y' ? 'bg-absent-soft' : ''}`}>
              <legend className="sr-only">{o.ad}</legend>
              <span className="w-8 shrink-0 text-[13px] text-muted">{o.no}</span>
              <span className="min-w-0 flex-1 font-medium md:text-[17px]">{o.ad}</span>
              <div className="flex shrink-0 overflow-hidden rounded-field border border-line">
                {DURUMLAR.map((x, i) => (
                  <label
                    key={x}
                    title={DURUM_BILGI[x].ad}
                    className={`flex size-11 cursor-pointer items-center justify-center bg-white text-[13px] font-bold text-muted hover:bg-surface-muted has-checked:text-white has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-primary sm:w-12 lg:w-24 lg:font-semibold ${i ? 'border-l border-gray-200' : ''} ${RENK[x]}`}
                  >
                    <input
                      type="radio"
                      name={`durum-${o.id}`}
                      value={x}
                      checked={secili === x}
                      onChange={() => setDurumlar((s) => ({ ...s, [o.id]: x }))}
                      className="sr-only"
                      aria-label={`${o.ad} ${DURUM_BILGI[x].ad}`}
                    />
                    <span className="lg:hidden">{DURUM_BILGI[x].kisa}</span>
                    <span className="hidden lg:inline">{DURUM_BILGI[x].ad}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
      </Card>
      {d.mesaj ? (
        <div className="mt-3">
          <Notice tone="danger">{d.mesaj}</Notice>
        </div>
      ) : null}
      <StickyActionBar>
        <SubmitButton>{isUpdate ? 'Yoklamayı güncelle' : 'Yoklamayı kaydet'}</SubmitButton>
      </StickyActionBar>
    </form>
  );
}
