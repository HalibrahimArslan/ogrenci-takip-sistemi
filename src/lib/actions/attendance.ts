'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { calistir, islem } from '../db';
import { kullaniciGerekli } from '../session';
import { aktifSinifMi, sinifaYetkili, sinifOgrencileri } from '../queries';
import { bugun, gecerliTarih, gunEkle } from '../date';
import { DURUMLAR, type Durum } from '../types';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { yoklamaSemasi } from '../schemas';

export async function yoklamaKaydet(sinifId: number, tarih: string, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const k = await kullaniciGerekli();
  const sonuc = parseWithZod(f, { schema: yoklamaSemasi });
  if (!sinifaYetkili(k, sinifId)) return sonuc.reply({ formErrors: ['Bu sınıfın yoklamasını yalnızca sınıf öğretmeni veya yönetici alabilir.'] });
  if (!aktifSinifMi(sinifId)) return sonuc.reply({ formErrors: ['Arşivdeki dönemin sınıflarına yoklama girilemez.'] });
  const enEski = k.rol === 'yonetici' ? gunEkle(bugun(), -30) : bugun();
  if (!gecerliTarih(tarih) || tarih > bugun() || tarih < enEski) return sonuc.reply({ formErrors: ['Bu tarih için yoklama alınamaz.'] });
  if (sonuc.status !== 'success') return sonuc.reply();

  const ogrenciler = sinifOgrencileri(sinifId);
  let gelmeyen = 0;
  islem(() => {
    for (const o of ogrenciler) {
      const d = String(f.get(`durum-${o.id}`) ?? 'G') as Durum;
      const durum = DURUMLAR.includes(d) ? d : 'G';
      if (durum === 'Y') gelmeyen++;
      calistir(
        `INSERT INTO yoklamalar (ogrenci_id, tarih, durum, alan_kullanici_id) VALUES (?, ?, ?, ?)
         ON CONFLICT(ogrenci_id, tarih) DO UPDATE SET durum = excluded.durum,
           alan_kullanici_id = excluded.alan_kullanici_id, kayit_zamani = datetime('now','localtime')`,
        o.id, tarih, durum, k.id,
      );
    }
  });
  revalidatePath('/', 'layout');
  // Gelmeyen varsa doğrudan veli bildirimi ekranına geçilir.
  if (gelmeyen > 0) redirect(`/notify/absence?sinif=${sinifId}&tarih=${tarih}&yeni=1`);
  redirect('/?yoklama=kaydedildi');
}
