// Tasarım sistemi: renkler, yazı ve boşluk ölçüleri tek yerde.
export const renk = {
  primary: '#1D4ED8',
  primarySoft: '#DBEAFE',
  text: '#111827',
  muted: '#4B5563',
  border: '#D1D5DB',
  divider: '#F3F4F6',
  background: '#F9FAFB',
  surface: '#FFFFFF',
  success: '#15803D',
  successSoft: '#DCFCE7',
  danger: '#B91C1C',
  dangerSoft: '#FEF2F2',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  info: '#6D28D9',
  infoSoft: '#EDE9FE',
  neutralSoft: '#F3F4F6',
};

export const yazi = {
  title: { fontSize: 24, lineHeight: 32, fontWeight: '700' as const },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '600' as const },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const },
};

export const bosluk = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 };

export const kose = { kart: 12, alan: 8, rozet: 999 };

export type Durum = 'G' | 'Y' | 'GK' | 'I';

export const durumBilgi: Record<Durum, { kisa: string; ad: string; renk: string; zemin: string }> = {
  G: { kisa: 'G', ad: 'Geldi', renk: renk.success, zemin: renk.successSoft },
  Y: { kisa: 'Y', ad: 'Gelmedi', renk: renk.danger, zemin: renk.dangerSoft },
  GK: { kisa: 'GK', ad: 'Geç kaldı', renk: renk.warning, zemin: renk.warningSoft },
  I: { kisa: 'İ', ad: 'İzinli', renk: renk.info, zemin: renk.infoSoft },
};

export const DURUMLAR: Durum[] = ['G', 'Y', 'GK', 'I'];

/** Tüm Stack ekranları için ortak başlık ayarları. */
export const yiginAyarlari = {
  headerTintColor: renk.primary,
  headerTitleStyle: { color: renk.text, fontWeight: '600' as const },
  headerStyle: { backgroundColor: renk.surface },
  headerBackTitle: 'Geri',
  contentStyle: { backgroundColor: renk.background },
};
