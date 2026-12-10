
/**
 * Telefonun mesaj uygulamasını alıcılar ve metinle açan sms: bağlantısı.
 * iOS çoklu alıcı için "sms:/open?addresses=" biçimini, Android "sms:a,b?body=" biçimini kullanır.
 */
export function smsBaglantisi(telefonlar: string[], metin: string, ios: boolean): string {
  const numaralar = telefonlar.map(uluslararasi);
  const govde = encodeURIComponent(metin);
  if (ios) {
    return numaralar.length === 1
      ? `sms:${numaralar[0]}&body=${govde}`
      : `sms:/open?addresses=${numaralar.join(',')}&body=${govde}`;
  }
  return `sms:${numaralar.join(',')}?body=${govde}`;
}

/** 05XXXXXXXXX -> +905XXXXXXXXX */
export function uluslararasi(tel: string): string {
  const d = tel.replace(/\D/g, '');
  if (d.startsWith('90')) return `+${d}`;
  if (d.startsWith('0')) return `+9${d}`;
  return `+90${d}`;
}

export const sonucMetni: Record<string, string> = {
  gonderildi: 'Gönderildi',
  acildi: 'SMS açıldı',
  hata: 'Gönderilemedi',
};

// GSM-7 alfabesi: bu karakterler dışında bir karakter varsa mesaj Unicode (70 karakter) olur.
const GSM =
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM_EK = '^{}\\[~]|€';

export function smsUzunluk(metin: string): { karakter: number; adet: number; unicode: boolean } {
  let gsm = 0;
  let unicode = false;
  for (const ch of metin) {
    if (GSM.includes(ch)) gsm += 1;
    else if (GSM_EK.includes(ch)) gsm += 2;
    else unicode = true;
  }
  const karakter = unicode ? [...metin].length : gsm;
  const tek = unicode ? 70 : 160;
  const parca = unicode ? 67 : 153;
  const adet = karakter === 0 ? 0 : karakter <= tek ? 1 : Math.ceil(karakter / parca);
  return { karakter, adet, unicode };
}

export function smsOzet(metin: string): string {
  const { karakter, adet, unicode } = smsUzunluk(metin);
  return `${karakter} karakter · ${adet} SMS${unicode && adet > 1 ? ' (Türkçe karakterler nedeniyle)' : ''}`;
}

export function sablonDoldur(sablon: string, degerler: Record<string, string>): string {
  return sablon.replace(/\{(\w+)\}/g, (tam, anahtar) => degerler[anahtar] ?? tam);
}

export const DEVAMSIZLIK_SABLONU =
  'Sayın veli, öğrenciniz {ad_soyad} {tarih} tarihinde kurumumuza gelmemiştir. {kurum_adi}';
