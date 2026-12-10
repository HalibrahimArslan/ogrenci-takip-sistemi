'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { bir, calistir } from '../db';
import { kullaniciGerekli } from '../session';
import { aktifSinifMi } from '../queries';
import { bugun } from '../date';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { dersKaydiSemasi } from '../schemas';

function duzenleyebilir(kullaniciId: number, yonetici: boolean, id: number) {
  const d = bir<{ ogretmen_id: number; sinif_id: number }>('SELECT ogretmen_id, sinif_id FROM ders_kayitlari WHERE id = ?', id);
  return !!d && aktifSinifMi(d.sinif_id) && (yonetici || d.ogretmen_id === kullaniciId);
}

export async function dersKaydet(id: number | null, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const k = await kullaniciGerekli();
  const sonuc = parseWithZod(f, { schema: dersKaydiSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  if (id && !duzenleyebilir(k.id, k.rol === 'yonetici', id)) return sonuc.reply({ formErrors: ['Bu kaydı yalnızca dersi giren öğretmen veya yönetici düzenleyebilir.'] });
  const v = sonuc.value;
  const fieldErrors: Record<string, string[]> = {};
  if (v.tarih > bugun()) fieldErrors.tarih = ['Geçerli bir tarih seçin (ileri tarih olamaz).'];
  if (!aktifSinifMi(v.sinif_id)) fieldErrors.sinif_id = ['Sınıf seçin.'];
  if (!bir('SELECT id FROM dersler WHERE id = ?', v.ders_id)) fieldErrors.ders_id = ['Ders seçin.'];
  if (!fieldErrors.ders_saati && !fieldErrors.tarih && bir('SELECT id FROM ders_kayitlari WHERE sinif_id = ? AND tarih = ? AND ders_saati = ? AND id != ?', v.sinif_id, v.tarih, v.ders_saati, id ?? 0)) {
    fieldErrors.ders_saati = ['Bu sınıfın bu ders saati için kayıt zaten var.'];
  }
  if (Object.keys(fieldErrors).length) return sonuc.reply({ fieldErrors });

  const deg = [v.sinif_id, v.ders_id, v.tarih, v.ders_saati, v.konu, v.aciklama || null, v.odev || null] as const;
  let kayitId = id;
  if (id) {
    calistir('UPDATE ders_kayitlari SET sinif_id = ?, ders_id = ?, tarih = ?, ders_saati = ?, konu = ?, aciklama = ?, odev = ? WHERE id = ?', ...deg, id);
  } else {
    kayitId = calistir('INSERT INTO ders_kayitlari (sinif_id, ders_id, tarih, ders_saati, konu, aciklama, odev, ogretmen_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', ...deg, k.id).id;
  }
  revalidatePath('/', 'layout');
  // Ödev girildiyse ve kullanıcı istediyse velilere bildirim ekranına geç.
  if (v.odev && v.odev_bildir) redirect(`/notify/bulk?ders=${kayitId}`);
  redirect('/lessons');
}

export async function dersSil(id: number) {
  const k = await kullaniciGerekli();
  if (!duzenleyebilir(k.id, k.rol === 'yonetici', id)) return;
  calistir('DELETE FROM ders_kayitlari WHERE id = ?', id);
  revalidatePath('/', 'layout');
  redirect('/lessons');
}
