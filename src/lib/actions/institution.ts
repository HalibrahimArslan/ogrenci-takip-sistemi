'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { bir, calistir } from '../db';
import { sifreHash, yoneticiGerekli } from '../session';
import { aktifDonem, aktifSinifMi } from '../queries';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import type { Rol } from '../types';
import { dersTanimSemasi, sinifSemasi } from '../schemas';
import { kullaniciSemasi, kurumAdiSemasi } from '../schemas';

export async function sinifKaydet(id: number | null, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await yoneticiGerekli();
  const sonuc = parseWithZod(f, { schema: sinifSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  const ad = sonuc.value.ad.toLocaleUpperCase('tr');
  const ogretmen = sonuc.value.ogretmen ?? null;
  if (id && !aktifSinifMi(id)) return sonuc.reply({ formErrors: ['Arşivdeki dönemin sınıfları değiştirilemez.'] });
  const donem = aktifDonem();
  if (bir('SELECT id FROM siniflar WHERE donem_id = ? AND ad = ? AND id != ?', donem.id, ad, id ?? 0)) {
    return sonuc.reply({ fieldErrors: { ad: ['Bu dönemde bu adla bir sınıf var.'] } });
  }
  if (id) calistir('UPDATE siniflar SET ad = ?, sinif_ogretmeni_id = ? WHERE id = ?', ad, ogretmen, id);
  else calistir('INSERT INTO siniflar (donem_id, ad, sinif_ogretmeni_id) VALUES (?, ?, ?)', donem.id, ad, ogretmen);
  revalidatePath('/', 'layout');
  redirect('/admin/classes');
}

export async function sinifSil(id: number) {
  await yoneticiGerekli();
  if (!aktifSinifMi(id)) redirect('/admin/classes');
  const n = bir<{ n: number }>('SELECT COUNT(*) AS n FROM sinif_kayitlari WHERE sinif_id = ?', id)?.n ?? 0;
  const d = bir<{ n: number }>('SELECT COUNT(*) AS n FROM ders_kayitlari WHERE sinif_id = ?', id)?.n ?? 0;
  if (n || d) redirect(`/admin/classes?duzenle=${id}&hata=${n ? 'ogrenci' : 'ders'}`);
  calistir('DELETE FROM siniflar WHERE id = ?', id);
  revalidatePath('/', 'layout');
  redirect('/admin/classes');
}

const ORNEK_DERSLER = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Edebiyat', 'Geometri'];

export async function dersEkle(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await yoneticiGerekli();
  const sonuc = parseWithZod(f, { schema: dersTanimSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  const { ad } = sonuc.value;
  if (bir('SELECT id FROM dersler WHERE lower(ad) = lower(?)', ad)) return sonuc.reply({ fieldErrors: { ad: ['Bu ders zaten var.'] } });
  calistir('INSERT INTO dersler (ad) VALUES (?)', ad);
  revalidatePath('/', 'layout');
  return sonuc.reply({ resetForm: true });
}

export async function ornekDersleriEkle() {
  await yoneticiGerekli();
  for (const d of ORNEK_DERSLER) calistir('INSERT OR IGNORE INTO dersler (ad) VALUES (?)', d);
  revalidatePath('/', 'layout');
}

export async function dersTanimSil(id: number) {
  await yoneticiGerekli();
  if (bir('SELECT id FROM ders_kayitlari WHERE ders_id = ?', id)) return;
  calistir('DELETE FROM dersler WHERE id = ?', id);
  revalidatePath('/', 'layout');
}

export async function kullaniciKaydet(id: number | null, _: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  const ben = await yoneticiGerekli();
  const kendisi = id === ben.id;
  const sonuc = parseWithZod(f, { schema: kullaniciSemasi(id, kendisi) });
  if (sonuc.status !== 'success') return sonuc.reply();
  const v = {
    ...sonuc.value,
    rol: kendisi ? 'yonetici' as const : sonuc.value.rol as Rol,
    aktif: kendisi ? true : !!sonuc.value.aktif,
  };
  if (bir('SELECT id FROM kullanicilar WHERE kullanici_adi = ? AND id != ?', v.kadi, id ?? 0)) {
    return sonuc.reply({ fieldErrors: { kadi: ['Bu kullanıcı adı alınmış.'] } });
  }

  if (id) {
    calistir('UPDATE kullanicilar SET ad = ?, soyad = ?, kullanici_adi = ?, telefon = ?, rol = ?, aktif = ? WHERE id = ?', v.ad, v.soyad, v.kadi, v.telefon || null, v.rol, v.aktif ? 1 : 0, id);
    if (v.sifre) calistir('UPDATE kullanicilar SET sifre_hash = ? WHERE id = ?', sifreHash(v.sifre), id);
    // Pasife alınan veya şifresi değişen kullanıcının açık oturumları kapatılır.
    if (!v.aktif || v.sifre) calistir('DELETE FROM oturumlar WHERE kullanici_id = ?', id);
  } else {
    calistir(
      'INSERT INTO kullanicilar (ad, soyad, kullanici_adi, telefon, sifre_hash, rol, aktif) VALUES (?, ?, ?, ?, ?, ?, ?)',
      v.ad, v.soyad, v.kadi, v.telefon || null, sifreHash(v.sifre), v.rol, v.aktif ? 1 : 0,
    );
  }
  revalidatePath('/', 'layout');
  redirect('/admin/teachers');
}

export async function kurumAdiKaydet(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await yoneticiGerekli();
  const sonuc = parseWithZod(f, { schema: kurumAdiSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  const { kurum: ad } = sonuc.value;
  calistir('UPDATE kurum_ayarlari SET kurum_adi = ? WHERE id = 1', ad);
  revalidatePath('/', 'layout');
  return sonuc.reply();
}
