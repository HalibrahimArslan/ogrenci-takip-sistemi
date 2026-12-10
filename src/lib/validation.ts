// Form doğrulama kuralları (ekran tasarımları dokümanındaki Y4 / Y5 kuralları)

const LETTER_PATTERN = /^[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû' ]+$/;

export function getNameError(value: string, fieldLabel = 'Ad'): string | null {
  const v = value.trim();
  if (v.length < 2) return `${fieldLabel} en az 2 harf olmalı.`;
  if (v.length > 50) return `${fieldLabel} en fazla 50 karakter olabilir.`;
  if (!LETTER_PATTERN.test(v)) return `${fieldLabel} yalnızca harf içerebilir.`;
  return null;
}

/** T.C. kimlik numarası: 11 hane, ilk hane 0 değil, 10. ve 11. hane algoritmaya uyar. */
export function isValidNationalId(nationalId: string): boolean {
  if (!/^[1-9]\d{10}$/.test(nationalId)) return false;
  const d = nationalId.split('').map(Number);
  const getSingleParameter = d[0] + d[2] + d[4] + d[6] + d[8];
  const evenSum = d[1] + d[3] + d[5] + d[7];
  const tenthDigit = (((getSingleParameter * 7 - evenSum) % 10) + 10) % 10;
  if (tenthDigit !== d[9]) return false;
  const total = d.slice(0, 10).reduce((a, b) => a + b, 0);
  return total % 10 === d[10];
}

export function getNationalIdError(nationalId: string): string | null {
  if (nationalId.length !== 11) return 'TC kimlik numarası 11 haneli olmalı.';
  if (!isValidNationalId(nationalId)) return 'TC kimlik numarası geçersiz.';
  return null;
}

export function digitsOnly(s: string): string {
  return s.replace(/\D/g, '');
}

/** Cep telefonu: 05XX XXX XX XX (11 hane). */
export function getPhoneError(tel: string): string | null {
  return /^05\d{9}$/.test(digitsOnly(tel)) ? null : 'Geçerli bir cep telefonu girin.';
}

export function formatPhone(tel: string): string {
  const d = digitsOnly(tel).slice(0, 11);
  const chunks = [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean);
  return chunks.join(' ');
}

export function maskNationalId(nationalId: string): string {
  if (nationalId.length < 5) return nationalId;
  return nationalId.slice(0, 3) + '******' + nationalId.slice(-2);
}

/** Adresin yalnızca sonundaki "İlçe / İl" kısmını gösterir; yoksa tamamen gizler. */
export function maskAddress(address: string): string {
  const m = address.trim().match(/(\S+)\s*\/\s*(\S+)$/);
  return m ? `${m[1]} / ${m[2]}` : '••••••';
}
