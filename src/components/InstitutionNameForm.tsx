'use client';

import { useActionState } from 'react';
import { kurumAdiKaydet } from '@/lib/actions/institution';
import { SubmitButton } from './SubmitButton';
import { Notice, TextField } from './ui';

export function InstitutionNameForm({ name }: { name: string }) {
  const [d, eylem] = useActionState(kurumAdiKaydet, {});
  return (
    <form action={eylem} className="space-y-4" noValidate>
      <TextField label="Kurum adı" name="kurum" defaultValue={d.degerler?.kurum ?? name} error={d.hatalar?.kurum} hint="Veli mesajlarının sonuna eklenir." />
      {d.tamam ? <Notice tone="success">{d.mesaj}</Notice> : null}
      <SubmitButton>Kaydet</SubmitButton>
    </form>
  );
}
