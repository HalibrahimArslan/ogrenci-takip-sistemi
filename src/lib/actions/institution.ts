'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { bir, calistir } from '../db';
import { adHatasi, sadeceRakam, telefonHatasi } from '../dogrulama';
import { sifreHash, yoneticiGerekli } from '../oturum';
import { aktifDonem, aktifSinifMi } from '../sorgular';
import { formDegerleri, type FormDurumu, type Rol } from '../tipler';

const metin = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export async function sinifKaydet(id: number | null, _: FormDurumu, f: FormData): Promise<FormDurumu> {
  await yoneticiGerekli();
  const ad = metin(f, 'ad').toLocaleUpperCase('tr');
  const ogretmen = Number(f.get('ogretmen')) || null;
  if (!ad) return { hatalar: { ad: 'Sınıf adını girin (örn. 7-A).' }, degerler: formDegerleri(f) };
  if (ad.length > 20) return { hatalar: { ad: 'En fazla 20 karakter.' }, degerler: formDegerleri(f) };
  const donem = aktifDonem();
  if (id && !aktifSinifMi(id)) return { mesaj: 'Arşivdeki dönemin sınıfları değiştirilemez.' };
  if (bir('SELECT id FROM siniflar WHERE donem_id = ? AND ad = ? AND id != ?', donem.id, ad, id ?? 0)) return { hatalar: { ad: 'Bu dönemde bu adla bir sınıf var.' }, degerler: formDegerleri(f) };
  if (id) calistir('UPDATE siniflar SET ad = ?, sinif_ogretmeni_id = ? WHERE id = ?', ad, ogretmen, id);
  else calistir('INSERT INTO siniflar (donem_id, ad, sinif_ogretmeni_id) VALUES (?, ?, ?)', donem.id, ad, ogretmen);
  revalidatePath('/', 'layout');
  redirect('/kurum/siniflar');
}

export async function sinifSil(id: number) {
  await yoneticiGerekli();
  if (!aktifSinifMi(id)) redirect('/kurum/siniflar');
  const n = bir<{ n: number }>('SELECT COUNT(*) AS n FROM sinif_kayitlari WHERE sinif_id = ?', id)?.n ?? 0;
  const d = bir<{ n: number }>('SELECT COUNT(*) AS n FROM ders_kayitlari WHERE sinif_id = ?', id)?.n ?? 0;
  if (n || d) redirect(`/kurum/siniflar?duzenle=${id}&hata=${n ? 'ogrenci' : 'ders'}`);
  calistir('DELETE FROM siniflar WHERE id = ?', id);
  revalidatePath('/', 'layout');
  redirect('/kurum/siniflar');
}

const ORNEK_DERSLER = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Edebiyat', 'Geometri'];

export async function dersEkle(_: FormDurumu, f: FormData): Promise<FormDurumu> {
  await yoneticiGerekli();
  const ad = metin(f, 'ad');
  if (!ad) return { hatalar: { ad: 'Ders adını girin.' } };
  if (ad.length > 40) return { hatalar: { ad: 'En fazla 40 karakter.' }, degerler: { ad } };
  if (bir('SELECT id FROM dersler WHERE lower(ad) = lower(?)', ad)) return { hatalar: { ad: 'Bu ders zaten var.' }, degerler: { ad } };
  calistir('INSERT INTO dersler (ad) VALUES (?)', ad);
  revalidatePath('/', 'layout');
  return { tamam: true };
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

export async function kullaniciKaydet(id: number | null, _: FormDurumu, f: FormData): Promise<FormDurumu> {
  const ben = await yoneticiGerekli();
  const kendisi = id === ben.id;
  const v = {
    ad: metin(f, 'ad'),
    soyad: metin(f, 'soyad'),
    kadi: metin(f, 'kadi').toLowerCase(),
    telefon: sadeceRakam(metin(f, 'telefon')),
    rol: (kendisi ? 'yonetici' : metin(f, 'rol')) as Rol,
    aktif: kendisi ? true : f.get('aktif') === 'on',
    sifre: String(f.get('sifre') ?? ''),
  };
  const h: Record<string, string> = {};
  const a = adHatasi(v.ad);
  if (a) h.ad = a;
  const s = adHatasi(v.soyad, 'Soyad');
  if (s) h.soyad = s;
  if (!/^[a-z0-9.]{3,30}$/.test(v.kadi)) h.kadi = '3–30 karakter; küçük harf, rakam ve nokta.';
  else if (bir('SELECT id FROM kullanicilar WHERE kullanici_adi = ? AND id != ?', v.kadi, id ?? 0)) h.kadi = 'Bu kullanıcı adı alınmış.';
  if (v.telefon && telefonHatasi(v.telefon)) h.telefon = 'Geçerli bir cep telefonu girin.';
  if (v.rol !== 'yonetici' && v.rol !== 'ogretmen') h.rol = 'Rol seçin.';
  if ((!id || v.sifre) && v.sifre.length < 8) h.sifre = 'Şifre en az 8 karakter olmalı.';
  if (Object.keys(h).length) return { hatalar: h, degerler: formDegerleri(f) };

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
  redirect('/kurum/ogretmenler');
}

export async function kurumAdiKaydet(_: FormDurumu, f: FormData): Promise<FormDurumu> {
  await yoneticiGerekli();
  const ad = metin(f, 'kurum');
  if (ad.length < 3) return { hatalar: { kurum: 'Kurum adını girin.' }, degerler: formDegerleri(f) };
  calistir('UPDATE kurum_ayarlari SET kurum_adi = ? WHERE id = 1', ad);
  revalidatePath('/', 'layout');
  return { tamam: true, mesaj: 'Kaydedildi.' };
}
