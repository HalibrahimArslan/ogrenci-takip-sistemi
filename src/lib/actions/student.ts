'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { bir, calistir, islem } from '../db';
import { yoneticiGerekli } from '../session';
import { aktifSinifMi } from '../queries';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { ogrenciSemasi, veliSemasi } from '../schemas';

export async function ogrenciKaydet(id: number | null, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await yoneticiGerekli();
  const sonuc = parseWithZod(f, { schema: ogrenciSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  const v = sonuc.value;
  const fieldErrors: Record<string, string[]> = {};
  if (bir('SELECT id FROM ogrenciler WHERE tc = ? AND id != ?', v.tc, id ?? 0)) fieldErrors.tc = ['Bu TC ile kayıtlı bir öğrenci var.'];
  if (!aktifSinifMi(v.sinif_id)) fieldErrors.sinif_id = ['Sınıf seçin.'];
  if (Object.keys(fieldErrors).length) return sonuc.reply({ fieldErrors });

  const degerler = [v.sinif_id, v.okul_no, v.ad, v.soyad, v.tc, v.okul, v.adres, v.anne_baba_durumu] as const;
  if (id) {
    const eski = bir<{ sinif_id: number }>('SELECT sinif_id FROM ogrenciler WHERE id = ?', id);
    islem(() => {
      calistir(
        'UPDATE ogrenciler SET sinif_id = ?, okul_no = ?, ad = ?, soyad = ?, tc = ?, okul = ?, adres = ?, anne_baba_durumu = ? WHERE id = ?',
        ...degerler, id,
      );
      // Sınıf değiştiyse sınıf kaydı geçmişi güncellenir.
      if (eski && eski.sinif_id !== v.sinif_id) {
        calistir("UPDATE sinif_kayitlari SET bitis = date('now','localtime'), ayrilma_nedeni = 'sinif_degisti' WHERE ogrenci_id = ? AND sinif_id = ?", id, eski.sinif_id);
        calistir('INSERT OR REPLACE INTO sinif_kayitlari (ogrenci_id, sinif_id) VALUES (?, ?)', id, v.sinif_id);
      }
    });
    revalidatePath('/', 'layout');
    redirect(`/students/${id}`);
  }
  const r = islem(() => {
    const yeni = calistir(
      'INSERT INTO ogrenciler (sinif_id, okul_no, ad, soyad, tc, okul, adres, anne_baba_durumu) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      ...degerler,
    );
    calistir('INSERT INTO sinif_kayitlari (ogrenci_id, sinif_id) VALUES (?, ?)', yeni.id, v.sinif_id);
    return yeni;
  });
  revalidatePath('/', 'layout');
  // Yeni öğrenciden sonra veli eklemeye geçilir.
  redirect(`/students/${r.id}/guardian?yeni=1`);
}

export async function ogrenciAktiflik(id: number) {
  await yoneticiGerekli();
  calistir('UPDATE ogrenciler SET aktif = 1 - aktif WHERE id = ?', id);
  revalidatePath('/', 'layout');
}

export async function veliKaydet(ogrenciId: number, veliId: number | null, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await yoneticiGerekli();
  const sonuc = parseWithZod(f, { schema: veliSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  const v = sonuc.value;

  const mevcut = bir<{ id: number; ad: string; soyad: string }>('SELECT id, ad, soyad FROM veliler WHERE telefon = ?', v.telefon);
  if (mevcut && mevcut.id !== veliId) {
    // Aynı numara başka veliye kayıtlı: onay alınırsa o veli öğrenciye bağlanır (kardeşler).
    if (v.bagla !== '1') {
      return sonuc.reply({ formErrors: [`Bu numara ${mevcut.ad} ${mevcut.soyad} adına kayıtlı. Kaydet'e tekrar basarsanız bu veli öğrenciye bağlanır.`] });
    }
    islem(() => {
      if (veliId) calistir('DELETE FROM ogrenci_veli WHERE ogrenci_id = ? AND veli_id = ?', ogrenciId, veliId);
      calistir('INSERT OR REPLACE INTO ogrenci_veli (ogrenci_id, veli_id, yakinlik) VALUES (?, ?, ?)', ogrenciId, mevcut.id, v.yakinlik);
    });
  } else {
    const sms = v.sms ?? false;
    islem(() => {
      if (veliId) {
        calistir('UPDATE veliler SET ad = ?, soyad = ?, telefon = ?, sms_alsin = ? WHERE id = ?', v.ad, v.soyad, v.telefon, sms ? 1 : 0, veliId);
        calistir('UPDATE ogrenci_veli SET yakinlik = ? WHERE ogrenci_id = ? AND veli_id = ?', v.yakinlik, ogrenciId, veliId);
      } else {
        const r = calistir('INSERT INTO veliler (ad, soyad, telefon, sms_alsin) VALUES (?, ?, ?, ?)', v.ad, v.soyad, v.telefon, sms ? 1 : 0);
        calistir('INSERT INTO ogrenci_veli (ogrenci_id, veli_id, yakinlik) VALUES (?, ?, ?)', ogrenciId, r.id, v.yakinlik);
      }
    });
  }
  revalidatePath('/', 'layout');
  redirect(`/students/${ogrenciId}`);
}

export async function veliKaldir(ogrenciId: number, veliId: number) {
  await yoneticiGerekli();
  islem(() => {
    calistir('DELETE FROM ogrenci_veli WHERE ogrenci_id = ? AND veli_id = ?', ogrenciId, veliId);
    // Başka öğrenciye bağlı değilse veli kaydı da silinir.
    calistir('DELETE FROM veliler WHERE id = ? AND NOT EXISTS (SELECT 1 FROM ogrenci_veli WHERE veli_id = ?)', veliId, veliId);
  });
  revalidatePath('/', 'layout');
  redirect(`/students/${ogrenciId}`);
}
