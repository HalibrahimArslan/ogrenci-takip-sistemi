'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { calistir, islem } from '../db';
import { kullaniciGerekli } from '../oturum';
import { aktifDonem, yetkiliSiniflar } from '../sorgular';
import { formDegerleri, type FormDurumu } from '../tipler';

export async function duyuruKaydet(_: FormDurumu, f: FormData): Promise<FormDurumu> {
  const k = await kullaniciGerekli();
  const baslik = String(f.get('baslik') ?? '').trim();
  const icerik = String(f.get('icerik') ?? '').trim();
  const hedefler = f.getAll('hedef').map(String);
  const tumKurum = k.rol === 'yonetici' && hedefler.includes('tum');
  const izinli = new Set(yetkiliSiniflar(k).map((s) => s.id));
  const siniflar = hedefler.map(Number).filter((id) => izinli.has(id));

  const h: Record<string, string> = {};
  if (!baslik) h.baslik = 'Başlık girin.';
  else if (baslik.length > 80) h.baslik = 'En fazla 80 karakter.';
  if (!icerik) h.icerik = 'Mesaj girin.';
  else if (icerik.length > 1000) h.icerik = 'En fazla 1000 karakter.';
  if (!tumKurum && siniflar.length === 0) h.hedef = 'En az bir sınıf seçin.';
  if (Object.keys(h).length) return { hatalar: h, degerler: { ...formDegerleri(f), hedef: hedefler.join(',') } };

  const id = islem(() => {
    const r = calistir(
      'INSERT INTO duyurular (yazar_id, baslik, icerik, tum_kurum, donem_id) VALUES (?, ?, ?, ?, ?)',
      k.id, baslik, icerik, tumKurum ? 1 : 0, aktifDonem().id,
    );
    if (!tumKurum) for (const s of siniflar) calistir('INSERT INTO duyuru_siniflari (duyuru_id, sinif_id) VALUES (?, ?)', r.id, s);
    return r.id;
  });
  revalidatePath('/', 'layout');
  redirect(`/bildirim/toplu?duyuru=${id}`);
}
