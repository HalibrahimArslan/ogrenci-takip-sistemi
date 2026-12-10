'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { calistir, hepsi, islem } from '../db';
import { yoneticiGerekli } from '../oturum';
import { aktifDonem } from '../sorgular';
import { bugun, gecerliTarih } from '../tarih';
import { formDegerleri, type FormDurumu } from '../tipler';

const metin = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

function donemHatalari(ad: string, baslangic: string, bitis: string) {
  const h: Record<string, string> = {};
  if (ad.length < 3) h.ad = 'Dönem adını girin (örn. 2027-2028).';
  else if (ad.length > 60) h.ad = 'En fazla 60 karakter.';
  if (!gecerliTarih(baslangic)) h.baslangic = 'Başlangıç tarihini seçin.';
  if (!gecerliTarih(bitis)) h.bitis = 'Bitiş tarihini seçin.';
  else if (gecerliTarih(baslangic) && bitis <= baslangic) h.bitis = 'Bitiş, başlangıçtan sonra olmalı.';
  return h;
}

/** Aktif dönemin adını ve tarihlerini günceller. */
export async function donemGuncelle(_: FormDurumu, f: FormData): Promise<FormDurumu> {
  await yoneticiGerekli();
  const v = { ad: metin(f, 'ad'), baslangic: metin(f, 'baslangic'), bitis: metin(f, 'bitis') };
  const h = donemHatalari(v.ad, v.baslangic, v.bitis);
  if (Object.keys(h).length) return { hatalar: h, degerler: formDegerleri(f) };
  calistir("UPDATE donemler SET ad = ?, baslangic = ?, bitis = ? WHERE durum = 'aktif'", v.ad, v.baslangic, v.bitis);
  revalidatePath('/', 'layout');
  return { tamam: true, mesaj: 'Dönem bilgileri kaydedildi.' };
}

/**
 * Yeni döneme geçiş (geri alınamaz):
 * 1. Eski dönem arşive alınır, yeni dönem aktif olur.
 * 2. Seçilen sınıflar yeni adlarıyla kopyalanır (sınıf öğretmeni korunur).
 * 3. Öğrenciler sınıflarının kopyasına aktarılır; "ayrılıyor" işaretliler ve sınıfı kopyalanmayanlar pasife alınır.
 */
export async function yeniDonemeGec(_: FormDurumu, f: FormData): Promise<FormDurumu> {
  await yoneticiGerekli();
  const eski = aktifDonem();
  const v = { ad: metin(f, 'ad'), baslangic: metin(f, 'baslangic'), bitis: metin(f, 'bitis') };
  const h = donemHatalari(v.ad, v.baslangic, v.bitis);
  if (!h.baslangic && v.baslangic <= eski.baslangic) h.baslangic = 'Yeni dönem, aktif dönemden sonra başlamalı.';

  const eskiSiniflar = hepsi<{ id: number; ad: string; sinif_ogretmeni_id: number | null }>(
    'SELECT id, ad, sinif_ogretmeni_id FROM siniflar WHERE donem_id = ?',
    eski.id,
  );
  const kopyalanacak = new Set(f.getAll('kopya').map(Number));
  const yeniAdlar = new Map<number, string>();
  for (const s of eskiSiniflar) {
    if (!kopyalanacak.has(s.id)) continue;
    const ad = metin(f, `ad-${s.id}`).toLocaleUpperCase('tr');
    if (!ad || ad.length > 20) h[`ad-${s.id}`] = 'Sınıf adını girin (en fazla 20 karakter).';
    else if ([...yeniAdlar.values()].includes(ad)) h[`ad-${s.id}`] = 'Bu ad başka bir sınıfa verildi.';
    yeniAdlar.set(s.id, ad);
  }
  if (f.get('onay') !== 'on') h.onay = 'Geçişi onaylayın.';
  if (Object.keys(h).length) {
    return { hatalar: h, degerler: { ...formDegerleri(f), kopya: [...kopyalanacak].join(','), ayril: f.getAll('ayril').join(',') } };
  }

  const ayrilan = new Set(f.getAll('ayril').map(Number));
  const ogrenciler = hepsi<{ id: number; sinif_id: number }>(
    'SELECT o.id, o.sinif_id FROM ogrenciler o JOIN siniflar s ON s.id = o.sinif_id WHERE s.donem_id = ? AND o.aktif = 1',
    eski.id,
  );
  const gun = bugun();

  islem(() => {
    calistir("UPDATE donemler SET durum = 'arsiv' WHERE id = ?", eski.id);
    const yeniDonem = calistir("INSERT INTO donemler (ad, baslangic, bitis, durum) VALUES (?, ?, ?, 'aktif')", v.ad, v.baslangic, v.bitis).id;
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
        calistir('INSERT OR REPLACE INTO sinif_kayitlari (ogrenci_id, sinif_id, baslangic) VALUES (?, ?, ?)', o.id, hedef, v.baslangic);
        calistir('UPDATE ogrenciler SET sinif_id = ? WHERE id = ?', hedef, o.id);
      } else {
        calistir("UPDATE sinif_kayitlari SET bitis = ?, ayrilma_nedeni = 'ayrildi' WHERE ogrenci_id = ? AND sinif_id = ?", gun, o.id, o.sinif_id);
        calistir('UPDATE ogrenciler SET aktif = 0 WHERE id = ?', o.id);
      }
    }
  });
  revalidatePath('/', 'layout');
  redirect('/kurum/donemler?gecis=tamam');
}

