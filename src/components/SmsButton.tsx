'use client';

import { useState, useTransition, type ReactNode } from 'react';
import { recordSmsOpened } from '@/lib/actions/notification';
import { createSmsLink } from '@/lib/sms';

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
  kind: 'absence' | 'announcement' | 'homework';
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
    const href = createSmsLink(recipients.map((r) => r.phone), message, isIos());
    startTransition(async () => {
      await recordSmsOpened({
        type: kind,
        message: message,
        recipients: recipients.map((r) => ({ guardianId: r.guardianId, phone: r.phone })),
        studentId: studentId,
        announcementId: announcementId,
        relatedDate: relatedDate,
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
