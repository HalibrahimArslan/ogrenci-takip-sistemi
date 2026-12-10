// Form şemaları (Zod). Hem istemcide (Conform ile anlık doğrulama) hem Server Action'da aynı şema kullanılır.
// Bu dosya sunucuya özel kod içe aktarmamalı: istemci bileşenleri de bunu yükler.
// Veritabanına bakan kurallar (benzersizlik, arşiv) şemada değil, eylemde kontrol edilir.
import { z } from 'zod';
import { adHatasi, sadeceRakam, tcHatasi, telefonHatasi } from './validation';
import { ANNE_BABA_DURUMLARI, YAKINLIKLAR } from './types';

/** Sınıf ekleme / düzenleme. */
export const sinifSemasi = z.object({
  ad: z.string({ error: 'Sınıf adını girin (örn. 7-A).' }).trim().max(20, { error: 'En fazla 20 karakter.' }),
  ogretmen: z.number().int().positive().optional(),
});

/** Ders tanımı ekleme. */
export const dersTanimSemasi = z.object({
  ad: z.string({ error: 'Ders adını girin.' }).trim().max(40, { error: 'En fazla 40 karakter.' }),
});

const adAlani = (alan: string) =>
  z.string({ error: adHatasi('', alan)! }).trim().superRefine((deger, ctx) => {
    const hata = adHatasi(deger, alan);
    if (hata) ctx.addIssue({ code: 'custom', message: hata });
  });

const kurumAdiAlani = z.string({ error: 'Kurum adını girin.' }).trim().min(3, { error: 'Kurum adını girin.' });
const kadiAlani = z.string({ error: '3–30 karakter; küçük harf, rakam ve nokta.' }).trim().toLowerCase()
  .regex(/^[a-z0-9.]{3,30}$/, { error: '3–30 karakter; küçük harf, rakam ve nokta.' });
const sifreAlani = z.string({ error: 'Şifre en az 8 karakter olmalı.' }).min(8, { error: 'Şifre en az 8 karakter olmalı.' });
const telefonAlani = z.string({ error: 'Geçerli bir cep telefonu girin.' }).transform(sadeceRakam)
  .refine((deger) => !telefonHatasi(deger), { error: 'Geçerli bir cep telefonu girin.' });
const istegeBagliTelefonAlani = z.string().optional().transform((deger) => sadeceRakam(deger ?? ''))
  .refine((deger) => !deger || !telefonHatasi(deger), { error: 'Geçerli bir cep telefonu girin.' });

export const girisSemasi = z.object({
  kadi: z.string().optional().transform((deger) => (deger ?? '').trim().toLowerCase()),
  sifre: z.string().optional().transform((deger) => deger ?? ''),
}).superRefine(({ kadi, sifre }, ctx) => {
  if (!kadi || !sifre) ctx.addIssue({ code: 'custom', message: 'Kullanıcı adı ve şifre boş olamaz.' });
});

export const kurulumSemasi = z.object({
  kurum: kurumAdiAlani,
  ad: adAlani('Ad'),
  soyad: adAlani('Soyad'),
  kadi: kadiAlani,
  sifre: sifreAlani,
  sifre2: z.string({ error: 'Şifreler aynı değil.' }),
}).superRefine((degerler, ctx) => {
  if (degerler.sifre !== degerler.sifre2) ctx.addIssue({ code: 'custom', path: ['sifre2'], message: 'Şifreler aynı değil.' });
});

export const sifreDegistirmeSemasi = z.object({
  eski: z.string({ error: 'Mevcut şifre hatalı.' }),
  yeni: sifreAlani,
  tekrar: z.string({ error: 'Şifreler aynı değil.' }),
}).superRefine((degerler, ctx) => {
  if (degerler.yeni !== degerler.tekrar) ctx.addIssue({ code: 'custom', path: ['tekrar'], message: 'Şifreler aynı değil.' });
});

export const duyuruSemasi = z.object({
  baslik: z.string().optional().transform((deger) => (deger ?? '').trim())
    .refine((deger) => !!deger, { error: 'Başlık girin.' }).refine((deger) => deger.length <= 80, { error: 'En fazla 80 karakter.' }),
  icerik: z.string().optional().transform((deger) => (deger ?? '').trim())
    .refine((deger) => !!deger, { error: 'Mesaj girin.' }).refine((deger) => deger.length <= 1000, { error: 'En fazla 1000 karakter.' }),
  hedef: z.array(z.string()).optional().default([]),
});

export const veliSemasi = z.object({
  ad: adAlani('Ad'),
  soyad: adAlani('Soyad'),
  telefon: telefonAlani,
  yakinlik: z.string({ error: 'Yakınlık seçin.' }).refine((deger) => YAKINLIKLAR.includes(deger), { error: 'Yakınlık seçin.' }),
  sms: z.boolean().optional(),
  bagla: z.string().optional(),
});

export const kurumAdiSemasi = z.object({ kurum: kurumAdiAlani });

export const dersKaydiSemasi = z.object({
  tarih: z.iso.date({ error: 'Geçerli bir tarih seçin (ileri tarih olamaz).' }),
  sinif_id: z.number({ error: 'Sınıf seçin.' }),
  ders_id: z.number({ error: 'Ders seçin.' }),
  ders_saati: z.number({ error: 'Ders saatini seçin.' }).int().min(1, { error: 'Ders saatini seçin.' }).max(8, { error: 'Ders saatini seçin.' }),
  konu: z.string({ error: 'İşlenen konuyu girin.' }).trim().min(1, { error: 'İşlenen konuyu girin.' }).max(120, { error: 'En fazla 120 karakter.' }),
  aciklama: z.string().optional().default('').transform((deger) => deger.trim()).refine((deger) => deger.length <= 1000, { error: 'En fazla 1000 karakter.' }),
  odev: z.string().optional().default('').transform((deger) => deger.trim()).refine((deger) => deger.length <= 500, { error: 'En fazla 500 karakter.' }),
  odev_bildir: z.boolean().optional(),
});

export const donemSemasi = z.object({
  ad: z.string({ error: 'Dönem adını girin (örn. 2027-2028).' }).trim().min(3, { error: 'Dönem adını girin (örn. 2027-2028).' }).max(60, { error: 'En fazla 60 karakter.' }),
  baslangic: z.iso.date({ error: 'Başlangıç tarihini seçin.' }),
  bitis: z.iso.date({ error: 'Bitiş tarihini seçin.' }),
}).superRefine(({ baslangic, bitis }, ctx) => {
  if (bitis <= baslangic) ctx.addIssue({ code: 'custom', path: ['bitis'], message: 'Bitiş, başlangıçtan sonra olmalı.' });
});

export const donemGecisSemasi = donemSemasi.extend({
  kopya: z.array(z.string()).optional().default([]),
  ayril: z.array(z.string()).optional().default([]),
  onay: z.boolean().optional(),
});

export const ogrenciSemasi = z.object({
  okul_no: z.string({ error: 'Öğrenci numarasını girin.' }).transform(sadeceRakam)
    .refine((deger) => /^\d{1,6}$/.test(deger), { error: 'Öğrenci numarasını girin.' }),
  ad: adAlani('Ad'),
  soyad: adAlani('Soyad'),
  tc: z.string({ error: 'TC kimlik numarası 11 haneli olmalı.' }).transform(sadeceRakam)
    .superRefine((deger, ctx) => {
      const hata = tcHatasi(deger);
      if (hata) ctx.addIssue({ code: 'custom', message: hata });
    }),
  okul: z.string({ error: 'Öğrencinin gittiği okulu girin.' }).trim().min(3, { error: 'Öğrencinin gittiği okulu girin.' }),
  sinif_id: z.number({ error: 'Sınıf seçin.' }),
  adres: z.string({ error: 'Adres en az 10 karakter olmalı.' }).trim().min(10, { error: 'Adres en az 10 karakter olmalı.' }).max(300, { error: 'Adres en fazla 300 karakter olabilir.' }),
  anne_baba_durumu: z.string({ error: 'Anne-baba durumunu seçin.' }).refine((deger) => ANNE_BABA_DURUMLARI.includes(deger), { error: 'Anne-baba durumunu seçin.' }),
});

export function kullaniciSemasi(id: number | null, isSelf: boolean) {
  return z.object({
    ad: adAlani('Ad'),
    soyad: adAlani('Soyad'),
    kadi: kadiAlani,
    telefon: istegeBagliTelefonAlani,
    rol: z.string().optional(),
    sifre: z.string().optional().default(''),
    aktif: z.boolean().optional(),
  }).superRefine((degerler, ctx) => {
    if (!isSelf && degerler.rol !== 'yonetici' && degerler.rol !== 'ogretmen') {
      ctx.addIssue({ code: 'custom', path: ['rol'], message: 'Rol seçin.' });
    }
    if ((!id || degerler.sifre) && degerler.sifre.length < 8) {
      ctx.addIssue({ code: 'custom', path: ['sifre'], message: 'Şifre en az 8 karakter olmalı.' });
    }
  });
}

export const yoklamaSemasi = z.object({}).catchall(z.string());
