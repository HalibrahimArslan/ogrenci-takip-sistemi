'use client';

import { useActionState } from 'react';
import { useForm } from '@conform-to/react';
import { parseWithZod } from '@conform-to/zod/v4';
import { telefonBicim } from '@/lib/validation';
import { kullaniciKaydet } from '@/lib/actions/institution';
import { kullaniciSemasi } from '@/lib/schemas';
import type { Kullanici } from '@/lib/types';
import { SubmitButton } from './SubmitButton';
import { FieldError, ChipGroup, Card, StickyActionBar, TextField } from './ui';

export function UserForm({ user, isSelf }: { user?: Kullanici; isSelf: boolean }) {
  const [lastResult, action] = useActionState(kullaniciKaydet.bind(null, user?.id ?? null), undefined);
  const schema = kullaniciSemasi(user?.id ?? null, isSelf);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: {
      ad: user?.ad ?? '',
      soyad: user?.soyad ?? '',
      kadi: user?.kullanici_adi ?? '',
      telefon: user?.telefon ? telefonBicim(user.telefon) : '',
      rol: user?.rol ?? 'ogretmen',
      sifre: '',
      aktif: user ? !!user.aktif : true,
    },
    onValidate: ({ formData }) => parseWithZod(formData, { schema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <Card className="space-y-4 p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ad" field={fields.ad} />
          <TextField label="Soyad" field={fields.soyad} />
        </div>
        <TextField label="Kullanıcı adı" field={fields.kadi} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" />
        <TextField label="Cep telefonu (isteğe bağlı)" field={fields.telefon} type="tel" placeholder="örn. 05XX XXX XX XX" />
        <TextField
          label={user ? 'Yeni şifre' : 'Şifre'}
          field={fields.sifre}
          type="text"
          autoComplete="new-password"
          hint={user ? 'Boş bırakırsanız şifre değişmez.' : 'En az 8 karakter. Öğretmene iletin; Profil sayfasından değiştirebilir.'}
        />
        {!isSelf ? (
          <>
            <ChipGroup
              label="Rol"
              field={fields.rol}
              options={[
                { label: 'Öğretmen', value: 'ogretmen' },
                { label: 'Yönetici', value: 'yonetici' },
              ]}
            />
            <label className="flex min-h-12 cursor-pointer items-center justify-between">
              <span>Hesap aktif</span>
              <input key={fields.aktif.key} type="checkbox" name={fields.aktif.name} form={fields.aktif.formId} defaultChecked={!!fields.aktif.initialValue} className="size-6 accent-primary" />
            </label>
          </>
        ) : null}
      </Card>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      <StickyActionBar>
        <SubmitButton>Kaydet</SubmitButton>
      </StickyActionBar>
    </form>
  );
}
