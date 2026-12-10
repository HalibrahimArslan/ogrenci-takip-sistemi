import type { NextRequest } from 'next/server';
import { kurumAdi, mevcutKullanici } from '@/lib/session';
import { bugun } from '@/lib/date';
import { dosyaAdi, durumListesi, filtreCoz } from '../studentStatusData';

/** Hücre: ; " veya satır sonu içeriyorsa tırnakla. Formül enjeksiyonuna karşı =,+,-,@ ile başlayan metne ' eklenir. */
function hucre(v: string | number | null): string {
  if (v === null) return '';
  let s = String(v);
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const tarihTr = (iso: string | null) => (iso ? iso.split('-').reverse().join('.') : '');
const oranTr = (o: number | null) => (o === null ? '' : o.toFixed(1).replace('.', ','));

/** Filtrelenmiş öğrenci durumu listesi; Excel (Türkçe) için UTF-8 BOM ve ; ayırıcı. */
export async function GET(request: NextRequest) {
  if (!kurumAdi()) return new Response('Kurulum tamamlanmadı.', { status: 401 });
  const k = await mevcutKullanici();
  if (!k || k.rol !== 'yonetici') return new Response('Bu dosyayı yalnızca yönetici indirebilir.', { status: 401 });

  const filtre = filtreCoz(Object.fromEntries(request.nextUrl.searchParams));
  const satirlar = durumListesi(filtre);

  const baslik = ['Öğrenci no', 'Ad', 'Soyad', 'Sınıf', 'Durum', 'Geldi', 'Gelmedi', 'Geç kaldı', 'İzinli', 'Devam oranı (%)', 'Son devamsızlık', 'Bildirim', 'Veli sayısı'];
  const govde = satirlar.map((r) =>
    [
      r.okul_no,
      r.ad,
      r.soyad,
      r.sinif_adi,
      r.aktif ? 'Aktif' : 'Pasif',
      r.g,
      r.y,
      r.gk,
      r.i,
      oranTr(r.oran),
      tarihTr(r.son_devamsizlik),
      r.bildirildi === null ? '' : r.bildirildi ? 'Bildirildi' : 'Bekliyor',
      r.veli_sayisi,
    ]
      .map(hucre)
      .join(';'),
  );
  const metin = '﻿' + [baslik.map(hucre).join(';'), ...govde].join('\r\n') + '\r\n';
  const ad = `ogrenci-durumu-${dosyaAdi(filtre.donem.ad)}-${bugun()}.csv`;

  return new Response(metin, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${ad}"`,
      'Cache-Control': 'no-store',
    },
  });
}
