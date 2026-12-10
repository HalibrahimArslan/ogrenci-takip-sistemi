// Form doğrulama kuralları (ekran tasarımları dokümanındaki Y4 / Y5 kuralları)

const HARF = /^[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû' ]+$/;

export function adHatasi(deger: string, alan = 'Ad'): string | null {
  const v = deger.trim();
  if (v.length < 2) return `${alan} en az 2 harf olmalı.`;
  if (v.length > 50) return `${alan} en fazla 50 karakter olabilir.`;
  if (!HARF.test(v)) return `${alan} yalnızca harf içerebilir.`;
  return null;
}

/** T.C. kimlik numarası: 11 hane, ilk hane 0 değil, 10. ve 11. hane algoritmaya uyar. */
export function tcGecerliMi(tc: string): boolean {
  if (!/^[1-9]\d{10}$/.test(tc)) return false;
  const d = tc.split('').map(Number);
  const tek = d[0] + d[2] + d[4] + d[6] + d[8];
  const cift = d[1] + d[3] + d[5] + d[7];
  const onuncu = (((tek * 7 - cift) % 10) + 10) % 10;
  if (onuncu !== d[9]) return false;
  const toplam = d.slice(0, 10).reduce((a, b) => a + b, 0);
  return toplam % 10 === d[10];
}

export function tcHatasi(tc: string): string | null {
  if (tc.length !== 11) return 'TC kimlik numarası 11 haneli olmalı.';
  if (!tcGecerliMi(tc)) return 'TC kimlik numarası geçersiz.';
  return null;
}

export function sadeceRakam(s: string): string {
  return s.replace(/\D/g, '');
}

/** Cep telefonu: 05XX XXX XX XX (11 hane). */
export function telefonHatasi(tel: string): string | null {
  return /^05\d{9}$/.test(sadeceRakam(tel)) ? null : 'Geçerli bir cep telefonu girin.';
}

export function telefonBicim(tel: string): string {
  const d = sadeceRakam(tel).slice(0, 11);
  const parca = [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean);
  return parca.join(' ');
}

export function maskeTc(tc: string): string {
  if (tc.length < 5) return tc;
  return tc.slice(0, 3) + '******' + tc.slice(-2);
}

/** Adresin yalnızca sonundaki "İlçe / İl" kısmını gösterir; yoksa tamamen gizler. */
export function maskeAdres(adres: string): string {
  const m = adres.trim().match(/(\S+)\s*\/\s*(\S+)$/);
  return m ? `${m[1]} / ${m[2]}` : '••••••';
}
