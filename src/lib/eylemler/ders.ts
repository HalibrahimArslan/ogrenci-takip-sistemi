'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { bir, calistir } from '../db';
import { kullaniciGerekli } from '../oturum';
import { aktifSinifMi } from '../sorgular';
import { bugun, gecerliTarih } from '../tarih';
import { formDegerleri, type FormDurumu } from '../tipler';

const metin = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

function duzenleyebilir(kullaniciId: number, yonetici: boolean, id: number) {
  const d = bir<{ ogretmen_id: number; sinif_id: number }>('SELECT ogretmen_id, sinif_id FROM ders_kayitlari WHERE id = ?', id);
  return !!d && aktifSinifMi(d.sinif_id) && (yonetici || d.ogretmen_id === kullaniciId);
}

export async function dersKaydet(id: number | null, _: FormDurumu, f: FormData): Promise<FormDurumu> {
  const k = await kullaniciGerekli();
  if (id && !duzenleyebilir(k.id, k.rol === 'yonetici', id)) return { mesaj: 'Bu kaydı yalnızca dersi giren öğretmen veya yönetici düzenleyebilir.' };
  const v = {
    tarih: metin(f, 'tarih'),
    sinif_id: Number(f.get('sinif_id')) || 0,
    ders_id: Number(f.get('ders_id')) || 0,
    ders_saati: Number(f.get('ders_saati')) || 0,
    konu: metin(f, 'konu'),
    aciklama: metin(f, 'aciklama'),
    odev: metin(f, 'odev'),
  };
  const h: Record<string, string> = {};
  if (!gecerliTarih(v.tarih) || v.tarih > bugun()) h.tarih = 'Geçerli bir tarih seçin (ileri tarih olamaz).';
  if (!aktifSinifMi(v.sinif_id)) h.sinif_id = 'Sınıf seçin.';
  if (!bir('SELECT id FROM dersler WHERE id = ?', v.ders_id)) h.ders_id = 'Ders seçin.';
  if (v.ders_saati < 1 || v.ders_saati > 8) h.ders_saati = 'Ders saatini seçin.';
  if (!v.konu) h.konu = 'İşlenen konuyu girin.';
  else if (v.konu.length > 120) h.konu = 'En fazla 120 karakter.';
  if (v.aciklama.length > 1000) h.aciklama = 'En fazla 1000 karakter.';
  if (v.odev.length > 500) h.odev = 'En fazla 500 karakter.';
  if (!h.ders_saati && !h.tarih && bir('SELECT id FROM ders_kayitlari WHERE sinif_id = ? AND tarih = ? AND ders_saati = ? AND id != ?', v.sinif_id, v.tarih, v.ders_saati, id ?? 0)) {
    h.ders_saati = 'Bu sınıfın bu ders saati için kayıt zaten var.';
  }
  if (Object.keys(h).length) return { hatalar: h, degerler: formDegerleri(f) };

  const deg = [v.sinif_id, v.ders_id, v.tarih, v.ders_saati, v.konu, v.aciklama || null, v.odev || null] as const;
  let kayitId = id;
  if (id) {
    calistir('UPDATE ders_kayitlari SET sinif_id = ?, ders_id = ?, tarih = ?, ders_saati = ?, konu = ?, aciklama = ?, odev = ? WHERE id = ?', ...deg, id);
  } else {
    kayitId = calistir('INSERT INTO ders_kayitlari (sinif_id, ders_id, tarih, ders_saati, konu, aciklama, odev, ogretmen_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', ...deg, k.id).id;
  }
  revalidatePath('/', 'layout');
  // Ödev girildiyse ve kullanıcı istediyse velilere bildirim ekranına geç.
  if (v.odev && f.get('odev_bildir') === 'on') redirect(`/bildirim/toplu?ders=${kayitId}`);
  redirect('/dersler');
}

export async function dersSil(id: number) {
  const k = await kullaniciGerekli();
  if (!duzenleyebilir(k.id, k.rol === 'yonetici', id)) return;
  calistir('DELETE FROM ders_kayitlari WHERE id = ?', id);
  revalidatePath('/', 'layout');
  redirect('/dersler');
}
