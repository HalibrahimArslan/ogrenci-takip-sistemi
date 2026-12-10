import 'server-only';
import { bir, hepsi } from './db';
import { kurumAdi } from './oturum';
import { sinifVelileri } from './sorgular';
import { kisaTarih } from './tarih';
import type { Kullanici } from './tipler';

// WhatsApp şablon parametreleri satır sonu ve sekme içeremez.
export const tekSatir = (s: string) => s.replace(/\s+/g, ' ').trim();

export function devamsizlikMetni(adSoyad: string, tarih: string, kurum: string) {
  return `Sayın veli, öğrenciniz ${adSoyad} ${kisaTarih(tarih)} tarihinde kurumumuza gelmemiştir. ${kurum}`;
}

/** Toplu bildirimin metni ve alıcıları (duyuru veya ödev). */
export function topluKaynak(kaynak: { duyuruId?: number; dersKaydiId?: number }, k: Kullanici) {
  const kurum = kurumAdi() ?? '';
  if (kaynak.duyuruId) {
    const d = bir<{ id: number; baslik: string; icerik: string; tum_kurum: number; yazar_id: number }>('SELECT * FROM duyurular WHERE id = ?', kaynak.duyuruId);
    if (!d || (k.rol !== 'yonetici' && d.yazar_id !== k.id)) return null;
    const hedef = d.tum_kurum
      ? ('hepsi' as const)
      : hepsi<{ sinif_id: number }>('SELECT sinif_id FROM duyuru_siniflari WHERE duyuru_id = ?', d.id).map((r) => r.sinif_id);
    return {
      tur: 'duyuru' as const, baslik: d.baslik, metin: d.icerik, duyuruId: d.id,
      parametreler: [tekSatir(kurum), tekSatir(d.icerik)], alicilar: sinifVelileri(hedef),
    };
  }
  if (kaynak.dersKaydiId) {
    const d = bir<{ sinif_id: number; tarih: string; odev: string | null; ders: string; ogretmen_id: number }>(
      'SELECT dk.sinif_id, dk.tarih, dk.odev, dk.ogretmen_id, d.ad AS ders FROM ders_kayitlari dk JOIN dersler d ON d.id = dk.ders_id WHERE dk.id = ?',
      kaynak.dersKaydiId,
    );
    if (!d?.odev || (k.rol !== 'yonetici' && d.ogretmen_id !== k.id)) return null;
    return {
      tur: 'odev' as const, baslik: `${d.ders} ödevi`, duyuruId: null,
      metin: `Sayın veli, ${kisaTarih(d.tarih)} ${d.ders} ödevi: ${d.odev} ${kurum}`.trim(),
      parametreler: [kisaTarih(d.tarih), tekSatir(d.ders), tekSatir(d.odev), tekSatir(kurum)],
      alicilar: sinifVelileri([d.sinif_id]),
    };
  }
  return null;
}

