'use client';

import { useActionState, useState } from 'react';
import { useServerForm } from '@/hooks/useServerForm';
import { parseWithZod } from '@conform-to/zod/v4';
import { saveAnnouncement } from '@/lib/actions/announcement';
import { announcementSchema } from '@/lib/schemas';
import { summarizeSms, getSmsLength } from '@/lib/sms';
import { SubmitButton } from './SubmitButton';
import { FieldError, TextField, StickyActionBar, ChipGroup, Card, TextArea } from './ui';

export function AnnouncementForm({ classrooms, isAdmin, institutionName, whatsappEnabled }: { classrooms: { id: number; name: string }[]; isAdmin: boolean; institutionName: string; whatsappEnabled: boolean }) {
  const [lastResult, action] = useActionState(saveAnnouncement, undefined);
  const [form, fields] = useServerForm({
    lastResult,
    defaultValue: { title: '', body: '', classroomIds: classrooms.length === 1 && !isAdmin ? [String(classrooms[0].id)] : [] },
    onValidate: ({ formData }) => parseWithZod(formData, { schema: announcementSchema }),
    shouldValidate: 'onBlur',
    shouldRevalidate: 'onInput',
  });
  const [body, setBody] = useState(String(fields.body.initialValue ?? ''));
  const count = getSmsLength(body).count;
  const options = [...(isAdmin ? [{ label: 'Tüm kurum', value: 'all' }] : []), ...classrooms.map((classroom) => ({ label: classroom.name, value: classroom.id }))];
  return (
    <form
      id={form.id}
      action={action}
      onSubmit={(e) => {
        if (!window.confirm('Duyuru kaydedilecek ve velilere bildirim ekranı açılacak. Devam edilsin mi?')) {
          e.preventDefault();
          return;
        }
        form.onSubmit(e);
      }}
      className="space-y-4"
      noValidate
    >
      <Card className="space-y-4 p-4">
        <TextField label="Başlık" field={fields.title} maxLength={80} hint="Uygulamada görünür, mesaja eklenmez." />
        <TextArea
          label="Mesaj"
          field={fields.body}
          onChange={(e) => setBody(e.target.value)}
          rows={5}
          maxLength={1000}
          placeholder={`örn. Sayın veli, ... ${institutionName}`}
          hint={
            whatsappEnabled
              ? 'WhatsApp mesajı onaylı şablonla gider; kurum adı şablonda yer alır.'
              : body
                ? `${summarizeSms(body)}${count > 1 ? ` · Mesaj ${count} SMS olarak gidecek.` : ''}`
                : 'Mesajın sonuna kurum adını yazmayı unutmayın.'
          }
        />
        <ChipGroup label="Kime" field={fields.classroomIds} multiple options={options} />
      </Card>
      <FieldError id={form.errorId}>{form.errors?.[0]}</FieldError>
      <StickyActionBar>
        <SubmitButton>Kaydet ve velilere bildir</SubmitButton>
      </StickyActionBar>
    </form>
  );
}
