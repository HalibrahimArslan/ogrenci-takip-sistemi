'use server';

import { redirect } from 'next/navigation';
import { bir, calistir, islem } from '../db';
import { adHatasi } from '../validation';
import { kullaniciGerekli, kurumAdi, oturumAc, oturumKapat, sifreDogru, sifreHash } from '../session';
import { formDegerleri, type FormDurumu } from '../types';

const metin = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

// Basit kaba kuvvet koruması: kullanıcı adı başına 5 hatalı denemede 5 dakika kilit (bellekte).
const denemeler = new Map<string, { adet: number; kilit: number }>();

export async function kurulumYap(_: FormDurumu, f: FormData): Promise<FormDurumu> {
  if (kurumAdi()) redirect('/login');
  const v = { kurum: metin(f, 'kurum'), ad: metin(f, 'ad'), soyad: metin(f, 'soyad'), kadi: metin(f, 'kadi').toLowerCase() };
  const sifre = String(f.get('sifre') ?? '');
  const hatalar: Record<string, string> = {};
  if (v.kurum.length < 3) hatalar.kurum = 'Kurum adını girin.';
  const a = adHatasi(v.ad);
  if (a) hatalar.ad = a;
  const s = adHatasi(v.soyad, 'Soyad');
  if (s) hatalar.soyad = s;
  if (!/^[a-z0-9.]{3,30}$/.test(v.kadi)) hatalar.kadi = '3–30 karakter; küçük harf, rakam ve nokta.';
  if (sifre.length < 8) hatalar.sifre = 'Şifre en az 8 karakter olmalı.';
  if (sifre !== String(f.get('sifre2') ?? '')) hatalar.sifre2 = 'Şifreler aynı değil.';
  if (Object.keys(hatalar).length) return { hatalar, degerler: formDegerleri(f) };

  const id = islem(() => {
    const r = calistir(
      "INSERT INTO kullanicilar (ad, soyad, kullanici_adi, sifre_hash, rol) VALUES (?, ?, ?, ?, 'yonetici')",
      v.ad, v.soyad, v.kadi, sifreHash(sifre),
    );
    calistir('INSERT INTO kurum_ayarlari (id, kurum_adi) VALUES (1, ?)', v.kurum);
    return r.id;
  });
  await oturumAc(id);
  redirect('/');
}

export async function girisYap(_: FormDurumu, f: FormData): Promise<FormDurumu> {
  const kadi = metin(f, 'kadi').toLowerCase();
  const sifre = String(f.get('sifre') ?? '');
  if (!kadi || !sifre) return { mesaj: 'Kullanıcı adı ve şifre boş olamaz.', degerler: formDegerleri(f) };
  const d = denemeler.get(kadi);
  if (d && d.kilit > Date.now()) return { mesaj: 'Çok fazla deneme. 5 dakika sonra tekrar deneyin.', degerler: formDegerleri(f) };

  const k = bir<{ id: number; sifre_hash: string }>('SELECT id, sifre_hash FROM kullanicilar WHERE kullanici_adi = ? AND aktif = 1', kadi);
  if (!k || !sifreDogru(sifre, k.sifre_hash)) {
    const adet = (d?.adet ?? 0) + 1;
    denemeler.set(kadi, adet >= 5 ? { adet: 0, kilit: Date.now() + 5 * 60_000 } : { adet, kilit: 0 });
    return { mesaj: adet >= 5 ? 'Çok fazla deneme. 5 dakika sonra tekrar deneyin.' : 'Kullanıcı adı veya şifre hatalı.', degerler: formDegerleri(f) };
  }
  denemeler.delete(kadi);
  await oturumAc(k.id);
  redirect('/');
}

export async function cikisYap() {
  await oturumKapat();
  redirect('/login');
}

export async function sifreDegistir(_: FormDurumu, f: FormData): Promise<FormDurumu> {
  const k = await kullaniciGerekli();
  const kayit = bir<{ sifre_hash: string }>('SELECT sifre_hash FROM kullanicilar WHERE id = ?', k.id);
  const eski = String(f.get('eski') ?? '');
  const yeni = String(f.get('yeni') ?? '');
  const hatalar: Record<string, string> = {};
  if (!kayit || !sifreDogru(eski, kayit.sifre_hash)) hatalar.eski = 'Mevcut şifre hatalı.';
  if (yeni.length < 8) hatalar.yeni = 'Şifre en az 8 karakter olmalı.';
  if (yeni !== String(f.get('tekrar') ?? '')) hatalar.tekrar = 'Şifreler aynı değil.';
  if (Object.keys(hatalar).length) return { hatalar, degerler: formDegerleri(f) };
  calistir('UPDATE kullanicilar SET sifre_hash = ? WHERE id = ?', sifreHash(yeni), k.id);
  return { tamam: true, mesaj: 'Şifreniz değiştirildi.' };
}
