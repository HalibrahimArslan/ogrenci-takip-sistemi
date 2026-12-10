'use server';

import { redirect } from 'next/navigation';
import { bir, calistir, islem } from '../db';
import { kullaniciGerekli, kurumAdi, oturumAc, oturumKapat, sifreDogru, sifreHash } from '../session';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { girisSemasi, kurulumSemasi, sifreDegistirmeSemasi } from '../schemas';

// Basit kaba kuvvet koruması: kullanıcı adı başına 5 hatalı denemede 5 dakika kilit (bellekte).
const denemeler = new Map<string, { adet: number; kilit: number }>();

export async function kurulumYap(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  if (kurumAdi()) redirect('/login');
  const sonuc = parseWithZod(f, { schema: kurulumSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  const { kurum, ad, soyad, kadi, sifre } = sonuc.value;

  const id = islem(() => {
    const r = calistir(
      "INSERT INTO kullanicilar (ad, soyad, kullanici_adi, sifre_hash, rol) VALUES (?, ?, ?, ?, 'yonetici')",
      ad, soyad, kadi, sifreHash(sifre),
    );
    calistir('INSERT INTO kurum_ayarlari (id, kurum_adi) VALUES (1, ?)', kurum);
    return r.id;
  });
  await oturumAc(id);
  redirect('/');
}

export async function girisYap(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const sonuc = parseWithZod(f, { schema: girisSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  const { kadi, sifre } = sonuc.value;
  const d = denemeler.get(kadi);
  if (d && d.kilit > Date.now()) return sonuc.reply({ formErrors: ['Çok fazla deneme. 5 dakika sonra tekrar deneyin.'] });

  const k = bir<{ id: number; sifre_hash: string }>('SELECT id, sifre_hash FROM kullanicilar WHERE kullanici_adi = ? AND aktif = 1', kadi);
  if (!k || !sifreDogru(sifre, k.sifre_hash)) {
    const adet = (d?.adet ?? 0) + 1;
    denemeler.set(kadi, adet >= 5 ? { adet: 0, kilit: Date.now() + 5 * 60_000 } : { adet, kilit: 0 });
    return sonuc.reply({ formErrors: [adet >= 5 ? 'Çok fazla deneme. 5 dakika sonra tekrar deneyin.' : 'Kullanıcı adı veya şifre hatalı.'] });
  }
  denemeler.delete(kadi);
  await oturumAc(k.id);
  redirect('/');
}

export async function cikisYap() {
  await oturumKapat();
  redirect('/login');
}

export async function sifreDegistir(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const k = await kullaniciGerekli();
  const sonuc = parseWithZod(f, { schema: sifreDegistirmeSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  const kayit = bir<{ sifre_hash: string }>('SELECT sifre_hash FROM kullanicilar WHERE id = ?', k.id);
  const { eski, yeni } = sonuc.value;
  if (!kayit || !sifreDogru(eski, kayit.sifre_hash)) return sonuc.reply({ fieldErrors: { eski: ['Mevcut şifre hatalı.'] } });
  calistir('UPDATE kullanicilar SET sifre_hash = ? WHERE id = ?', sifreHash(yeni), k.id);
  return sonuc.reply({ resetForm: true });
}
