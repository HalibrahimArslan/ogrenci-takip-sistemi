import 'server-only';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { bir, calistir } from './db';
import type { Kullanici } from './tipler';

const CEREZ = 'oturum';
const SURE_GUN = 30;

export function sifreHash(sifre: string): string {
  const tuz = randomBytes(16).toString('hex');
  return `${tuz}:${scryptSync(sifre, tuz, 64).toString('hex')}`;
}

export function sifreDogru(sifre: string, kayitli: string): boolean {
  const [tuz, hash] = kayitli.split(':');
  if (!tuz || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = scryptSync(sifre, tuz, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function kurumAdi(): string | null {
  return bir<{ kurum_adi: string }>('SELECT kurum_adi FROM kurum_ayarlari WHERE id = 1')?.kurum_adi ?? null;
}

export async function oturumAc(kullaniciId: number) {
  const token = randomBytes(32).toString('hex');
  const bitis = new Date(Date.now() + SURE_GUN * 86400_000);
  calistir('INSERT INTO oturumlar (token, kullanici_id, bitis) VALUES (?, ?, ?)', token, kullaniciId, bitis.toISOString());
  (await cookies()).set(CEREZ, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: bitis,
  });
}

export async function oturumKapat() {
  const c = await cookies();
  const token = c.get(CEREZ)?.value;
  if (token) calistir('DELETE FROM oturumlar WHERE token = ?', token);
  c.delete(CEREZ);
}

/** Giriş yapmış kullanıcı (yoksa null). */
export async function mevcutKullanici(): Promise<Kullanici | null> {
  const token = (await cookies()).get(CEREZ)?.value;
  if (!token) return null;
  return (
    bir<Kullanici>(
      `SELECT k.id, k.ad, k.soyad, k.kullanici_adi, k.telefon, k.rol, k.aktif
       FROM oturumlar o JOIN kullanicilar k ON k.id = o.kullanici_id
       WHERE o.token = ? AND o.bitis > ? AND k.aktif = 1`,
      token,
      new Date().toISOString(),
    ) ?? null
  );
}

/** Korumalı sayfa ve eylemler için: oturum yoksa girişe, kurum kurulmamışsa kuruluma yönlendirir. */
export async function kullaniciGerekli(): Promise<Kullanici> {
  if (!kurumAdi()) redirect('/kurulum');
  const k = await mevcutKullanici();
  if (!k) redirect('/giris');
  return k;
}

export async function yoneticiGerekli(): Promise<Kullanici> {
  const k = await kullaniciGerekli();
  if (k.rol !== 'yonetici') redirect('/');
  return k;
}
