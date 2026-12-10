'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { calistir, islem } from '../db';
import { kullaniciGerekli } from '../oturum';
import { sinifaYetkili, sinifOgrencileri } from '../sorgular';
import { bugun, gecerliTarih, gunEkle } from '../tarih';
import { DURUMLAR, type Durum, type FormDurumu } from '../tipler';

export async function yoklamaKaydet(sinifId: number, tarih: string, _: FormDurumu, f: FormData): Promise<FormDurumu> {
  const k = await kullaniciGerekli();
  if (!sinifaYetkili(k, sinifId)) return { mesaj: 'Bu sınıfın yoklamasını yalnızca sınıf öğretmeni veya yönetici alabilir.' };
  const enEski = k.rol === 'yonetici' ? gunEkle(bugun(), -30) : bugun();
  if (!gecerliTarih(tarih) || tarih > bugun() || tarih < enEski) return { mesaj: 'Bu tarih için yoklama alınamaz.' };

  const ogrenciler = sinifOgrencileri(sinifId);
  let gelmeyen = 0;
  islem(() => {
    for (const o of ogrenciler) {
      const d = String(f.get(`durum-${o.id}`) ?? 'G') as Durum;
      const durum = DURUMLAR.includes(d) ? d : 'G';
      if (durum === 'Y') gelmeyen++;
      calistir(
        `INSERT INTO yoklamalar (ogrenci_id, tarih, durum, alan_kullanici_id) VALUES (?, ?, ?, ?)
         ON CONFLICT(ogrenci_id, tarih) DO UPDATE SET durum = excluded.durum,
           alan_kullanici_id = excluded.alan_kullanici_id, kayit_zamani = datetime('now','localtime')`,
        o.id, tarih, durum, k.id,
      );
    }
  });
  revalidatePath('/', 'layout');
  // Gelmeyen varsa doğrudan veli bildirimi ekranına geçilir.
  if (gelmeyen > 0) redirect(`/bildirim/devamsiz?sinif=${sinifId}&tarih=${tarih}&yeni=1`);
  redirect('/?yoklama=kaydedildi');
}
