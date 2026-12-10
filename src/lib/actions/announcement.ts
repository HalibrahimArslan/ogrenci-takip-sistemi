'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { calistir, islem } from '../db';
import { kullaniciGerekli } from '../session';
import { aktifDonem, yetkiliSiniflar } from '../queries';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { duyuruSemasi } from '../schemas';

export async function duyuruKaydet(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const k = await kullaniciGerekli();
  const sonuc = parseWithZod(f, { schema: duyuruSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  const { baslik, icerik, hedef: hedefler } = sonuc.value;
  const tumKurum = k.rol === 'yonetici' && hedefler.includes('tum');
  const izinli = new Set(yetkiliSiniflar(k).map((s) => s.id));
  const siniflar = hedefler.map(Number).filter((id) => izinli.has(id));

  if (!tumKurum && siniflar.length === 0) return sonuc.reply({ fieldErrors: { hedef: ['En az bir sınıf seçin.'] } });

  const id = islem(() => {
    const r = calistir(
      'INSERT INTO duyurular (yazar_id, baslik, icerik, tum_kurum, donem_id) VALUES (?, ?, ?, ?, ?)',
      k.id, baslik, icerik, tumKurum ? 1 : 0, aktifDonem().id,
    );
    if (!tumKurum) for (const s of siniflar) calistir('INSERT INTO duyuru_siniflari (duyuru_id, sinif_id) VALUES (?, ?)', r.id, s);
    return r.id;
  });
  revalidatePath('/', 'layout');
  redirect(`/notify/bulk?duyuru=${id}`);
}
