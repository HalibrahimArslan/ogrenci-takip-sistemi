'use client';

import { useEffect, useRef } from 'react';
import { Toaster, toast } from 'sonner';

/**
 * Success toasts (sonner). Shows the flash a Server Action left before redirecting, then deletes the cookie.
 * Form errors are never toasts; they stay next to their fields.
 * Phones: bottom, above the tab bar. Tablet and desktop: bottom right.
 */
export function AppToaster({ flash }: { flash: { id: string; message: string } | null }) {
  const shownId = useRef<string | null>(null);

  useEffect(() => {
    if (!flash || shownId.current === flash.id) return;
    shownId.current = flash.id;
    toast.success(flash.message);
    document.cookie = 'flash=; Max-Age=0; path=/; SameSite=Lax';
  }, [flash]);

  return (
    <Toaster
      position="bottom-right"
      mobileOffset={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))', left: '1rem', right: '1rem' }}
      closeButton
      toastOptions={{ duration: 3500 }}
    />
  );
}
