'use server';

import { revalidatePath } from 'next/cache';
import { calistir, hepsi } from '../db';
import { kullaniciGerekli, kurumAdi } from '../oturum';
import { ogrenciVelileri, sinifaYetkili } from '../sorgular';
import { devamsizlikMetni, tekSatir, topluKaynak } from '../bildirimVerisi';
import { kisaTarih } from '../tarih';
import { sablonGonder, whatsappAcik } from '../whatsapp';
import type { Kullanici } from '../tipler';

type Tur = 'devamsizlik' | 'duyuru' | 'odev';

export interface GonderimRaporu {
  gonderilen?: number;
  hatali?: { ad: string; hata: string }[];
  mesaj?: string;
}

function kaydet(k: Kullanici, b: {
  veliId: number | null; ogrenciId?: number | null; duyuruId?: number | null; telefon: string; metin: string;
  tur: Tur; kanal: 'whatsapp' | 'sms'; ilgiliTarih?: string | null; sonuc: string; hata?: string | null;
}) {
  calistir(
    `INSERT INTO bildirimler (gonderen_id, veli_id, ogrenci_id, duyuru_id, telefon, metin, tur, kanal, ilgili_tarih, sonuc, hata)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    k.id, b.veliId, b.ogrenciId ?? null, b.duyuruId ?? null, b.telefon, b.metin, b.tur, b.kanal, b.ilgiliTarih ?? null, b.sonuc, b.hata ?? null,
  );
}

/** Devamsız öğrencilerin seçili velilerine WhatsApp şablon mesajı gönderir. */
export async function devamsizWhatsapp(sinifId: number, tarih: string, _: GonderimRaporu, f: FormData): Promise<GonderimRaporu> {
  const k = await kullaniciGerekli();
  if (!sinifaYetkili(k, sinifId)) return { mesaj: 'Bu sınıf için yetkiniz yok.' };
  if (!whatsappAcik()) return { mesaj: 'WhatsApp ayarlı değil.' };
  const kurum = kurumAdi() ?? '';
  const ogrenciler = hepsi<{ id: number; ad: string; soyad: string }>(
    `SELECT o.id, o.ad, o.soyad FROM yoklamalar y JOIN ogrenciler o ON o.id = y.ogrenci_id
     WHERE o.sinif_id = ? AND y.tarih = ? AND y.durum = 'Y'`,
    sinifId, tarih,
  );
  const secili = new Set(f.getAll('veli').map(String));
  let gonderilen = 0;
  const hatali: { ad: string; hata: string }[] = [];
  for (const o of ogrenciler) {
    const adSoyad = `${o.ad} ${o.soyad}`;
    for (const v of ogrenciVelileri(o.id)) {
      if (!secili.has(`${o.id}-${v.id}`)) continue;
      const sonuc = await sablonGonder(v.telefon, 'devamsizlik', [tekSatir(adSoyad), kisaTarih(tarih), tekSatir(kurum)]);
      kaydet(k, {
        veliId: v.id, ogrenciId: o.id, telefon: v.telefon, metin: devamsizlikMetni(adSoyad, tarih, kurum), tur: 'devamsizlik',
        kanal: 'whatsapp', ilgiliTarih: tarih, sonuc: sonuc.tamam ? 'gonderildi' : 'hata', hata: sonuc.tamam ? null : sonuc.hata,
      });
      if (sonuc.tamam) gonderilen++;
      else hatali.push({ ad: `${v.ad} ${v.soyad} (${adSoyad})`, hata: sonuc.hata });
    }
  }
  revalidatePath('/', 'layout');
  return { gonderilen, hatali };
}

/** Duyuru veya ödevi tüm alıcılara WhatsApp ile gönderir. */
// İkinci parametre useActionState'in önceki durumu; kullanılmıyor.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function topluWhatsapp(kaynak: { duyuruId?: number; dersKaydiId?: number }, _onceki: GonderimRaporu): Promise<GonderimRaporu> {
  const k = await kullaniciGerekli();
  if (!whatsappAcik()) return { mesaj: 'WhatsApp ayarlı değil.' };
  const v = topluKaynak(kaynak, k);
  if (!v) return { mesaj: 'Kayıt bulunamadı veya yetkiniz yok.' };
  let gonderilen = 0;
  const hatali: { ad: string; hata: string }[] = [];
  for (const a of v.alicilar) {
    const sonuc = await sablonGonder(a.telefon, v.tur, v.parametreler);
    kaydet(k, {
      veliId: a.veli_id, duyuruId: v.duyuruId, telefon: a.telefon, metin: v.metin, tur: v.tur, kanal: 'whatsapp',
      sonuc: sonuc.tamam ? 'gonderildi' : 'hata', hata: sonuc.tamam ? null : sonuc.hata,
    });
    if (sonuc.tamam) gonderilen++;
    else hatali.push({ ad: a.ad, hata: sonuc.hata });
  }
  revalidatePath('/', 'layout');
  return { gonderilen, hatali };
}

/** SMS bağlantısı açıldığında kayıt tutar (teslimat doğrulanamaz). */
export async function smsAcildiKaydet(b: {
  tur: Tur; metin: string; alicilar: { veliId: number; telefon: string }[]; ogrenciId?: number; duyuruId?: number; ilgiliTarih?: string;
}) {
  const k = await kullaniciGerekli();
  for (const a of b.alicilar.slice(0, 50)) {
    kaydet(k, {
      veliId: a.veliId, ogrenciId: b.ogrenciId, duyuruId: b.duyuruId, telefon: a.telefon, metin: b.metin.slice(0, 2000),
      tur: b.tur, kanal: 'sms', ilgiliTarih: b.ilgiliTarih, sonuc: 'acildi',
    });
  }
  revalidatePath('/', 'layout');
}
