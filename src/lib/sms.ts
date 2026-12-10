import * as SMS from 'expo-sms';

export type SmsSonuc = 'gonderildi' | 'iptal' | 'acildi' | 'yok';

/**
 * Telefonun kendi SMS uygulamasını alıcılar ve metinle açar.
 * iOS 'sent' / 'cancelled' döndürür; Android her zaman 'unknown' döndürür ("açıldı" sayılır).
 */
export async function smsAc(telefonlar: string[], metin: string): Promise<SmsSonuc> {
  if (!(await SMS.isAvailableAsync())) return 'yok';
  const { result } = await SMS.sendSMSAsync(telefonlar, metin);
  if (result === 'sent') return 'gonderildi';
  if (result === 'cancelled') return 'iptal';
  return 'acildi';
}

export const sonucMetni: Record<string, string> = {
  gonderildi: 'Gönderildi',
  acildi: 'Açıldı',
  iptal: 'İptal edildi',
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
