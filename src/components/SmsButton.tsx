'use client';

import { useState, useTransition, type ReactNode } from 'react';
import { smsAcildiKaydet } from '@/lib/actions/notification';
import { smsBaglantisi } from '@/lib/sms';

export type SmsRecipient = { guardianId: number; phone: string };

function isIos() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

/**
 * Opens the phone's messaging app with recipients and text prefilled, and logs that it was opened.
 * Desktop browsers usually have no SMS handler, so this is meant to be used on a phone.
 */
export function SmsButton({
  recipients, message, kind, studentId, announcementId, relatedDate, children, className = 'btn-secondary', opened, onOpened,
}: {
  recipients: SmsRecipient[];
  message: string;
  kind: 'devamsizlik' | 'duyuru' | 'odev';
  studentId?: number;
  announcementId?: number;
  relatedDate?: string;
  children: ReactNode;
  className?: string;
  opened?: boolean;
  onOpened?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [openedHere, setOpenedHere] = useState(false);
  const open = () => {
    const href = smsBaglantisi(recipients.map((r) => r.phone), message, isIos());
    startTransition(async () => {
      await smsAcildiKaydet({
        tur: kind,
        metin: message,
        alicilar: recipients.map((r) => ({ veliId: r.guardianId, telefon: r.phone })),
        ogrenciId: studentId,
        duyuruId: announcementId,
        ilgiliTarih: relatedDate,
      });
      setOpenedHere(true);
      onOpened?.();
    });
    window.location.href = href;
  };
  return (
    <button type="button" onClick={open} disabled={pending || recipients.length === 0} className={className}>
      {opened || openedHere ? 'Tekrar aç' : children}
    </button>
  );
}
