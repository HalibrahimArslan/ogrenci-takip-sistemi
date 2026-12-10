'use client';

import { useActionState, useEffect, useRef } from 'react';
import { dersEkle } from '@/lib/actions/institution';
import { SubmitButton } from './SubmitButton';
import { TextField } from './ui';

export function SubjectForm() {
  const [d, eylem] = useActionState(dersEkle, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (d.tamam) ref.current?.reset();
  }, [d]);
  return (
    <form ref={ref} action={eylem} className="flex items-start gap-2" noValidate>
      <TextField label="Ders adı" name="ad" defaultValue={d.degerler?.ad} error={d.hatalar?.ad} placeholder="Matematik" maxLength={40} className="flex-1" />
      <SubmitButton className="mt-7">Ekle</SubmitButton>
    </form>
  );
}
