'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/SubmitButton';
import { Notice } from '@/components/ui';
import { testWhatsAppConnection } from '@/lib/actions/institution';

/** Kayıtlı bilgilerle Meta'ya okuma isteği atar ve sonucu gösterir. Veliye mesaj gönderilmez. */
export function WhatsAppTestButton() {
  const [check, action] = useActionState(testWhatsAppConnection, null);
  return (
    <form action={action} className="space-y-3">
      {check ? (
        <Notice tone={check.success ? 'success' : 'danger'}>
          <p className="font-medium">{check.message}</p>
          {check.details.length ? (
            <ul className="mt-1 list-disc pl-5">
              {check.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          ) : null}
        </Notice>
      ) : null}
      <SubmitButton variant="btn-secondary" pendingLabel="Test ediliyor…">
        Bağlantıyı test et
      </SubmitButton>
    </form>
  );
}
