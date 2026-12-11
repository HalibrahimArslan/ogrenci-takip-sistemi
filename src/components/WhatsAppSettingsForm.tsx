'use client';

import { useActionState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { saveWhatsAppSettings } from '@/lib/actions/institution';
import { whatsappSettingsSchema } from '@/lib/schemas';
import type { WhatsAppSettingsDisplay } from '@/lib/whatsapp';
import { SubmitButton } from './SubmitButton';
import { FieldError, Notice, TextField } from './ui';

const DEFAULTS = {
  apiVersion: 'v27.0',
  templateLanguage: 'tr',
  absenceTemplate: 'devamsizlik_bildirimi',
  announcementTemplate: 'kurum_duyurusu',
  homeworkTemplate: 'odev_bildirimi',
};

/**
 * WhatsApp Cloud API ayarları. Kayıtlı erişim anahtarı istemciye hiç gelmez; yalnızca `settings.tokenHint`
 * (son 4 karakter) gösterilir. Anahtar alanı boş bırakılırsa kayıtlı anahtar korunur.
 */
export function WhatsAppSettingsForm({ settings }: { settings: WhatsAppSettingsDisplay | null }) {
  const [lastResult, action] = useActionState(saveWhatsAppSettings, undefined);
  const [form, fields] = useServerForm({
    lastResult,
    defaultValue: {
      accessToken: '',
      phoneNumberId: settings?.phoneNumberId ?? '',
      businessAccountId: settings?.businessAccountId ?? '',
      apiVersion: settings?.apiVersion ?? DEFAULTS.apiVersion,
      templateLanguage: settings?.templateLanguage ?? DEFAULTS.templateLanguage,
      absenceTemplate: settings?.absenceTemplate ?? DEFAULTS.absenceTemplate,
      announcementTemplate: settings?.announcementTemplate ?? DEFAULTS.announcementTemplate,
      homeworkTemplate: settings?.homeworkTemplate ?? DEFAULTS.homeworkTemplate,
    },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: whatsappSettingsSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  const tokenHint = settings?.tokenHint;

  return (
    <form id={form.id} action={action} onSubmit={form.onSubmit} className="space-y-4" noValidate>
      <TextField
        // Kayıttan sonra (updatedAt değişince) alan yeniden kurulur ve yazılan anahtar ekrandan silinir.
        key={settings?.updatedAt ?? 'new'}
        label="Kalıcı erişim anahtarı"
        field={fields.accessToken}
        type="password"
        autoComplete="off"
        spellCheck={false}
        placeholder={tokenHint ? `Kayıtlı: ${tokenHint}` : 'EAAG…'}
        hint={tokenHint ? `Kayıtlı anahtar ${tokenHint} ile bitiyor. Değiştirmek istemiyorsanız boş bırakın.` : 'Meta İşletme Ayarları → Sistem kullanıcıları → Anahtar oluştur.'}
      />
      <TextField
        label="Telefon numarası kimliği"
        field={fields.phoneNumberId}
        inputMode="numeric"
        autoComplete="off"
        hint="Phone number ID: WhatsApp → API Setup ekranında. Telefon numarasının kendisi değildir."
      />
      <TextField
        label="İşletme hesabı kimliği (isteğe bağlı)"
        field={fields.businessAccountId}
        inputMode="numeric"
        autoComplete="off"
        hint="WhatsApp Business Account ID. Girilirse bağlantı testinde şablonların onay durumu da kontrol edilir."
      />

      <fieldset className="space-y-4">
        <legend className="field-label">Mesaj şablonları</legend>
        <TextField label="Devamsızlık şablonu" field={fields.absenceTemplate} autoComplete="off" spellCheck={false} />
        <TextField label="Duyuru şablonu" field={fields.announcementTemplate} autoComplete="off" spellCheck={false} />
        <TextField label="Ödev şablonu" field={fields.homeworkTemplate} autoComplete="off" spellCheck={false} />
        <TextField label="Şablon dili" field={fields.templateLanguage} autoComplete="off" spellCheck={false} hint="Meta'da şablonu oluşturduğunuz dil kodu (Türkçe: tr)." />
      </fieldset>

      <details className="text-sm">
        <summary className="min-h-11 cursor-pointer py-2 text-muted">Gelişmiş</summary>
        <TextField label="Graph API sürümü" field={fields.apiVersion} autoComplete="off" spellCheck={false} hint="Genellikle değiştirmeniz gerekmez." />
      </details>

      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      {lastResult?.status === 'success' ? <Notice tone="success">Kaydedildi. Aşağıdan bağlantıyı test edebilirsiniz.</Notice> : null}
      <SubmitButton>Kaydet</SubmitButton>
    </form>
  );
}
