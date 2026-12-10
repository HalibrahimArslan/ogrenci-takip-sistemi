'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { bir, calistir, islem } from '../db';
import { adHatasi, sadeceRakam, tcHatasi, telefonHatasi } from '../dogrulama';
import { yoneticiGerekli } from '../oturum';
import { aktifSinifMi } from '../sorgular';
import { ANNE_BABA_DURUMLARI, YAKINLIKLAR, formDegerleri, type FormDurumu } from '../tipler';

const metin = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export async function ogrenciKaydet(id: number | null, _: FormDurumu, f: FormData): Promise<FormDurumu> {
  await yoneticiGerekli();
  const v = {
    okul_no: sadeceRakam(metin(f, 'okul_no')),
    ad: metin(f, 'ad'),
    soyad: metin(f, 'soyad'),
    tc: sadeceRakam(metin(f, 'tc')),
    okul: metin(f, 'okul'),
    sinif_id: Number(f.get('sinif_id')) || 0,
    adres: metin(f, 'adres'),
    anne_baba_durumu: metin(f, 'anne_baba_durumu'),
  };
  const h: Record<string, string> = {};
  if (!/^\d{1,6}$/.test(v.okul_no)) h.okul_no = 'Öğrenci numarasını girin.';
  const a = adHatasi(v.ad);
  if (a) h.ad = a;
  const s = adHatasi(v.soyad, 'Soyad');
  if (s) h.soyad = s;
  const t = tcHatasi(v.tc);
  if (t) h.tc = t;
  else if (bir('SELECT id FROM ogrenciler WHERE tc = ? AND id != ?', v.tc, id ?? 0)) h.tc = 'Bu TC ile kayıtlı bir öğrenci var.';
  if (v.okul.length < 3) h.okul = 'Öğrencinin gittiği okulu girin.';
  if (!aktifSinifMi(v.sinif_id)) h.sinif_id = 'Sınıf seçin.';
  if (v.adres.length < 10) h.adres = 'Adres en az 10 karakter olmalı.';
  else if (v.adres.length > 300) h.adres = 'Adres en fazla 300 karakter olabilir.';
  if (!ANNE_BABA_DURUMLARI.includes(v.anne_baba_durumu)) h.anne_baba_durumu = 'Anne-baba durumunu seçin.';
  if (Object.keys(h).length) return { hatalar: h, degerler: formDegerleri(f) };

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
    redirect(`/ogrenciler/${id}`);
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
  redirect(`/ogrenciler/${r.id}/veli?yeni=1`);
}

export async function ogrenciAktiflik(id: number) {
  await yoneticiGerekli();
  calistir('UPDATE ogrenciler SET aktif = 1 - aktif WHERE id = ?', id);
  revalidatePath('/', 'layout');
}

export async function veliKaydet(ogrenciId: number, veliId: number | null, _: FormDurumu, f: FormData): Promise<FormDurumu & { bagla?: string }> {
  await yoneticiGerekli();
  const v = { ad: metin(f, 'ad'), soyad: metin(f, 'soyad'), telefon: sadeceRakam(metin(f, 'telefon')), yakinlik: metin(f, 'yakinlik'), sms: f.get('sms') === 'on' };
  const h: Record<string, string> = {};
  const a = adHatasi(v.ad);
  if (a) h.ad = a;
  const s = adHatasi(v.soyad, 'Soyad');
  if (s) h.soyad = s;
  const t = telefonHatasi(v.telefon);
  if (t) h.telefon = t;
  if (!YAKINLIKLAR.includes(v.yakinlik)) h.yakinlik = 'Yakınlık seçin.';
  if (Object.keys(h).length) return { hatalar: h, degerler: formDegerleri(f) };

  const mevcut = bir<{ id: number; ad: string; soyad: string }>('SELECT id, ad, soyad FROM veliler WHERE telefon = ?', v.telefon);
  if (mevcut && mevcut.id !== veliId) {
    // Aynı numara başka veliye kayıtlı: onay alınırsa o veli bu öğrenciye bağlanır (kardeşler).
    if (f.get('bagla') !== '1') {
      return { degerler: formDegerleri(f), bagla: `Bu numara ${mevcut.ad} ${mevcut.soyad} adına kayıtlı. Kaydet'e tekrar basarsanız bu veli öğrenciye bağlanır.` };
    }
    islem(() => {
      if (veliId) calistir('DELETE FROM ogrenci_veli WHERE ogrenci_id = ? AND veli_id = ?', ogrenciId, veliId);
      calistir('INSERT OR REPLACE INTO ogrenci_veli (ogrenci_id, veli_id, yakinlik) VALUES (?, ?, ?)', ogrenciId, mevcut.id, v.yakinlik);
    });
  } else {
    islem(() => {
      if (veliId) {
        calistir('UPDATE veliler SET ad = ?, soyad = ?, telefon = ?, sms_alsin = ? WHERE id = ?', v.ad, v.soyad, v.telefon, v.sms ? 1 : 0, veliId);
        calistir('UPDATE ogrenci_veli SET yakinlik = ? WHERE ogrenci_id = ? AND veli_id = ?', v.yakinlik, ogrenciId, veliId);
      } else {
        const r = calistir('INSERT INTO veliler (ad, soyad, telefon, sms_alsin) VALUES (?, ?, ?, ?)', v.ad, v.soyad, v.telefon, v.sms ? 1 : 0);
        calistir('INSERT INTO ogrenci_veli (ogrenci_id, veli_id, yakinlik) VALUES (?, ?, ?)', ogrenciId, r.id, v.yakinlik);
      }
    });
  }
  revalidatePath('/', 'layout');
  redirect(`/ogrenciler/${ogrenciId}`);
}

export async function veliKaldir(ogrenciId: number, veliId: number) {
  await yoneticiGerekli();
  islem(() => {
    calistir('DELETE FROM ogrenci_veli WHERE ogrenci_id = ? AND veli_id = ?', ogrenciId, veliId);
    // Başka öğrenciye bağlı değilse veli kaydı da silinir.
    calistir('DELETE FROM veliler WHERE id = ? AND NOT EXISTS (SELECT 1 FROM ogrenci_veli WHERE veli_id = ?)', veliId, veliId);
  });
  revalidatePath('/', 'layout');
}
