export type Rol = 'yonetici' | 'ogretmen';
export type Durum = 'G' | 'Y' | 'GK' | 'I';

export const DURUMLAR: Durum[] = ['G', 'Y', 'GK', 'I'];

export const DURUM_BILGI: Record<Durum, { kisa: string; ad: string }> = {
  G: { kisa: 'G', ad: 'Geldi' },
  Y: { kisa: 'Y', ad: 'Gelmedi' },
  GK: { kisa: 'GK', ad: 'Geç kaldı' },
  I: { kisa: 'İ', ad: 'İzinli' },
};

export interface Kullanici {
  id: number;
  ad: string;
  soyad: string;
  kullanici_adi: string;
  telefon: string | null;
  rol: Rol;
  aktif: number;
}

export interface Sinif {
  id: number;
  ad: string;
  sinif_ogretmeni_id: number | null;
  ogretmen_adi: string | null;
  ogrenci_sayisi: number;
}

export interface Ogrenci {
  id: number;
  sinif_id: number;
  sinif_adi?: string;
  okul_no: string;
  ad: string;
  soyad: string;
  tc: string;
  okul: string;
  adres: string;
  anne_baba_durumu: string;
  aktif: number;
}

export interface Veli {
  id: number;
  ad: string;
  soyad: string;
  telefon: string;
  sms_alsin: number;
  yakinlik?: string;
}

export interface Ders {
  id: number;
  ad: string;
}

export interface DersKaydi {
  id: number;
  sinif_id: number;
  ders_id: number;
  ogretmen_id: number;
  tarih: string;
  ders_saati: number;
  konu: string;
  aciklama: string | null;
  odev: string | null;
  sinif_adi?: string;
  ders_adi?: string;
  ogretmen_adi?: string;
}

export const ANNE_BABA_DURUMLARI = ['Birlikte', 'Ayrı / Boşanmış', 'Anne vefat', 'Baba vefat', 'İkisi de vefat'];
export const YAKINLIKLAR = ['Anne', 'Baba', 'Vasi', 'Diğer'];

