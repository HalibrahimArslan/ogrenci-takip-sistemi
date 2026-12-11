import 'server-only';
import { cookies } from 'next/headers';

// One-shot success message carried across a Server Action's redirect and shown as a toast on the next page.
// Readable by the browser on purpose: the toaster deletes it right after showing it. Never put personal data in it.

const FLASH_COOKIE = 'flash';

export type Flash = { id: string; message: string };

/** Call in a Server Action just before `redirect()`. */
export async function setFlash(message: string) {
  const flash: Flash = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, message };
  (await cookies()).set(FLASH_COOKIE, JSON.stringify(flash), { path: '/', maxAge: 60, sameSite: 'lax', httpOnly: false });
}

/** Pending flash for this request, if any (the layout passes it to the toaster). */
export async function readFlash(): Promise<Flash | null> {
  const raw = (await cookies()).get(FLASH_COOKIE)?.value;
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<Flash>;
    return typeof value.id === 'string' && typeof value.message === 'string' ? { id: value.id, message: value.message } : null;
  } catch {
    return null;
  }
}
