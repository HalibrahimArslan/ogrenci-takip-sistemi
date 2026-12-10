'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { calistir, hepsi, islem } from '../db';
import { yoneticiGerekli } from '../session';
import { aktifDonem } from '../queries';
import { bugun } from '../date';
import { parseWithZod } from '@conform-to/zod/v4';
import type { SubmissionResult } from '@conform-to/react';
import { donemGecisSemasi, donemSemasi } from '../schemas';

/** Aktif dönemin adını ve tarihlerini günceller. */
export async function donemGuncelle(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await yoneticiGerekli();
  const sonuc = parseWithZod(f, { schema: donemSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  const { ad, baslangic, bitis } = sonuc.value;
  calistir("UPDATE donemler SET ad = ?, baslangic = ?, bitis = ? WHERE durum = 'aktif'", ad, baslangic, bitis);
  revalidatePath('/', 'layout');
  return sonuc.reply();
}

/**
 * Yeni döneme geçiş (geri alınamaz):
 * 1. Eski dönem arşive alınır, yeni dönem aktif olur.
 * 2. Seçilen sınıflar yeni adlarıyla kopyalanır (sınıf öğretmeni korunur).
 * 3. Öğrenciler sınıflarının kopyasına aktarılır; "ayrılıyor" işaretliler ve sınıfı kopyalanmayanlar pasife alınır.
 */
export async function yeniDonemeGec(_: SubmissionResult<string[]> | undefined, f: FormData): Promise<SubmissionResult<string[]>> {
  await yoneticiGerekli();
  const eski = aktifDonem();
  const sonuc = parseWithZod(f, { schema: donemGecisSemasi });
  if (sonuc.status !== 'success') return sonuc.reply();
  const { ad, baslangic, bitis } = sonuc.value;
  const h: Record<string, string[]> = {};
  if (baslangic <= eski.baslangic) h.baslangic = ['Yeni dönem, aktif dönemden sonra başlamalı.'];

  const eskiSiniflar = hepsi<{ id: number; ad: string; sinif_ogretmeni_id: number | null }>(
    'SELECT id, ad, sinif_ogretmeni_id FROM siniflar WHERE donem_id = ?',
    eski.id,
  );
  const kopyalanacak = new Set(sonuc.value.kopya.map(Number));
  const yeniAdlar = new Map<number, string>();
  for (const s of eskiSiniflar) {
    if (!kopyalanacak.has(s.id)) continue;
    const sinifAdi = String(f.get(`ad-${s.id}`) ?? '').trim().toLocaleUpperCase('tr');
    if (!sinifAdi || sinifAdi.length > 20) h[`ad-${s.id}`] = ['Sınıf adını girin (en fazla 20 karakter).'];
    else if ([...yeniAdlar.values()].includes(sinifAdi)) h[`ad-${s.id}`] = ['Bu ad başka bir sınıfa verildi.'];
    yeniAdlar.set(s.id, sinifAdi);
  }
  if (f.get('onay') !== 'on') h.onay = ['Geçişi onaylayın.'];
  if (Object.keys(h).length) return sonuc.reply({ fieldErrors: h });

  const ayrilan = new Set(sonuc.value.ayril.map(Number));
  const ogrenciler = hepsi<{ id: number; sinif_id: number }>(
    'SELECT o.id, o.sinif_id FROM ogrenciler o JOIN siniflar s ON s.id = o.sinif_id WHERE s.donem_id = ? AND o.aktif = 1',
    eski.id,
  );
  const gun = bugun();

  islem(() => {
    calistir("UPDATE donemler SET durum = 'arsiv' WHERE id = ?", eski.id);
    const yeniDonem = calistir("INSERT INTO donemler (ad, baslangic, bitis, durum) VALUES (?, ?, ?, 'aktif')", ad, baslangic, bitis).id;
    const harita = new Map<number, number>();
    for (const s of eskiSiniflar) {
      if (!kopyalanacak.has(s.id)) continue;
      const yeni = calistir(
        'INSERT INTO siniflar (donem_id, ad, sinif_ogretmeni_id, kopya_kaynagi_id) VALUES (?, ?, ?, ?)',
        yeniDonem, yeniAdlar.get(s.id)!, s.sinif_ogretmeni_id, s.id,
      ).id;
      harita.set(s.id, yeni);
    }
    for (const o of ogrenciler) {
      const hedef = harita.get(o.sinif_id);
      if (!ayrilan.has(o.id) && hedef) {
        calistir("UPDATE sinif_kayitlari SET bitis = ?, ayrilma_nedeni = 'aktarildi' WHERE ogrenci_id = ? AND sinif_id = ?", gun, o.id, o.sinif_id);
        calistir('INSERT OR REPLACE INTO sinif_kayitlari (ogrenci_id, sinif_id, baslangic) VALUES (?, ?, ?)', o.id, hedef, baslangic);
        calistir('UPDATE ogrenciler SET sinif_id = ? WHERE id = ?', hedef, o.id);
      } else {
        calistir("UPDATE sinif_kayitlari SET bitis = ?, ayrilma_nedeni = 'ayrildi' WHERE ogrenci_id = ? AND sinif_id = ?", gun, o.id, o.sinif_id);
        calistir('UPDATE ogrenciler SET aktif = 0 WHERE id = ?', o.id);
      }
    }
  });
  revalidatePath('/', 'layout');
  redirect('/admin/periods?gecis=tamam');
}

