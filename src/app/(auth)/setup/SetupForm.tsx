'use client';

import { useActionState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { SubmitButton } from '@/components/SubmitButton';
import { FieldError, TextField, Card } from '@/components/ui';
import { setupSchema } from '@/lib/schemas';
import { completeSetup } from '@/lib/actions/session';

export function SetupForm() {
  const [lastResult, action] = useActionState(completeSetup, undefined);
  const [form, fields] = useServerForm({
    lastResult,
    defaultValue: { institutionName: '', firstName: '', lastName: '', username: '', password: '', passwordConfirmation: '' },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: setupSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <Card className="p-4">
        <TextField label="Kurum adı" field={fields.institutionName} placeholder="örn. Başarı Dershanesi" hint="Dershanenizin adı. Veli mesajlarının sonuna eklenir." />
      </Card>
      <Card className="space-y-4 p-4">
        <h2 className="text-lg font-semibold">Yönetici hesabı</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ad" field={fields.firstName} autoComplete="given-name" />
          <TextField label="Soyad" field={fields.lastName} autoComplete="family-name" />
        </div>
        <TextField label="Kullanıcı adı" field={fields.username} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" placeholder="örn. ayse.yilmaz" />
        <TextField label="Şifre" field={fields.password} type="password" hint="En az 8 karakter" autoComplete="new-password" />
        <TextField label="Şifre (tekrar)" field={fields.passwordConfirmation} type="password" autoComplete="new-password" />
      </Card>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      <SubmitButton className="w-full">Kurulumu tamamla</SubmitButton>
    </form>
  );
}
