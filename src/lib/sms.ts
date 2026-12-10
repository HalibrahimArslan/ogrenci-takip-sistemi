
/**
 * Telefonun mesaj uygulamasını alıcılar ve metinle açan sms: bağlantısı.
 * iOS çoklu alıcı için "sms:/open?addresses=" biçimini, Android "sms:a,b?body=" biçimini kullanır.
 */
export function createSmsLink(phoneNumbers: string[], message: string, ios: boolean): string {
  const phoneNumbersFormatted = phoneNumbers.map(toInternationalPhone);
  const encodedMessage = encodeURIComponent(message);
  if (ios) {
    return phoneNumbersFormatted.length === 1
      ? `sms:${phoneNumbersFormatted[0]}&body=${encodedMessage}`
      : `sms:/open?addresses=${phoneNumbersFormatted.join(',')}&body=${encodedMessage}`;
  }
  return `sms:${phoneNumbersFormatted.join(',')}?body=${encodedMessage}`;
}

/** 05XXXXXXXXX -> +905XXXXXXXXX */
export function toInternationalPhone(tel: string): string {
  const d = tel.replace(/\D/g, '');
  if (d.startsWith('90')) return `+${d}`;
  if (d.startsWith('0')) return `+9${d}`;
  return `+90${d}`;
}

// GSM-7 alfabesi: bu characterCountler dışında bir characterCount varsa mesaj Unicode (70 characterCount) olur.
const GSM =
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM_EXTENDED = '^{}\\[~]|€';

export function getSmsLength(message: string): { characterCount: number; count: number; unicode: boolean } {
  let gsm = 0;
  let unicode = false;
  for (const ch of message) {
    if (GSM.includes(ch)) gsm += 1;
    else if (GSM_EXTENDED.includes(ch)) gsm += 2;
    else unicode = true;
  }
  const characterCount = unicode ? [...message].length : gsm;
  const singleMessageLimit = unicode ? 70 : 160;
  const segmentSize = unicode ? 67 : 153;
  const count = characterCount === 0 ? 0 : characterCount <= singleMessageLimit ? 1 : Math.ceil(characterCount / segmentSize);
  return { characterCount, count, unicode };
}

export function summarizeSms(message: string): string {
  const { characterCount, count, unicode } = getSmsLength(message);
  return `${characterCount} characterCount · ${count} SMS${unicode && count > 1 ? ' (Türkçe characterCountler nedeniyle)' : ''}`;
}

export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
}

export const ABSENCE_TEMPLATE =
  'Sayın veli, öğrenciniz {studentName} {date} tarihinde kurumumuza gelmemiştir. {institutionName}';
