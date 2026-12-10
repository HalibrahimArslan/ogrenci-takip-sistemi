'use client';

import { useActionState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { SubmitButton } from '@/components/SubmitButton';
import { FieldError, TextField, Card } from '@/components/ui';
import { kurulumSemasi } from '@/lib/schemas';
import { kurulumYap } from '@/lib/actions/session';

export function SetupForm() {
  const [lastResult, action] = useActionState(kurulumYap, undefined);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: { kurum: '', ad: '', soyad: '', kadi: '', sifre: '', sifre2: '' },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: kurulumSemasi }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <Card className="p-4">
        <TextField label="Kurum adı" field={fields.kurum} placeholder="örn. Başarı Dershanesi" hint="Dershanenizin adı. Veli mesajlarının sonuna eklenir." />
      </Card>
      <Card className="space-y-4 p-4">
        <h2 className="text-lg font-semibold">Yönetici hesabı</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ad" field={fields.ad} autoComplete="given-name" />
          <TextField label="Soyad" field={fields.soyad} autoComplete="family-name" />
        </div>
        <TextField label="Kullanıcı adı" field={fields.kadi} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" placeholder="örn. ayse.yilmaz" />
        <TextField label="Şifre" field={fields.sifre} type="password" hint="En az 8 karakter" autoComplete="new-password" />
        <TextField label="Şifre (tekrar)" field={fields.sifre2} type="password" autoComplete="new-password" />
      </Card>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      <SubmitButton className="w-full">Kurulumu tamamla</SubmitButton>
    </form>
  );
}
