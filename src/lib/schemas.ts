// Form şemaları (Zod). Hem istemcide (Conform ile anlık doğrulama) hem Server Action'da aynı şema kullanılır.
// Bu dosya sunucuya özel kod içe aktarmamalı: istemci bileşenleri de bunu yükler.
// Veritabanına bakan kurallar (benzersizlik, arşiv) şemada değil, eylemde kontrol edilir.
import { z } from 'zod';
import { getNameError, digitsOnly, getNationalIdError, getPhoneError } from './validation';
import { PARENT_STATUSES, RELATIONSHIPS } from './types';

/** Sınıf ekleme / düzenleme. */
export const classroomSchema = z.object({
  name: z.string({ error: 'Sınıf adını girin (örn. 7-A).' }).trim().max(20, { error: 'En fazla 20 karakter.' }),
  teacherId: z.number().int().positive().optional(),
});

/** Ders tanımı ekleme. */
export const subjectSchema = z.object({
  name: z.string({ error: 'Ders adını girin.' }).trim().max(40, { error: 'En fazla 40 karakter.' }),
});

const nameField = (fieldName: string) =>
  z.string({ error: getNameError('', fieldName)! }).trim().superRefine((value, ctx) => {
    const error = getNameError(value, fieldName);
    if (error) ctx.addIssue({ code: 'custom', message: error });
  });

const institutionNameField = z.string({ error: 'Kurum adını girin.' }).trim().min(3, { error: 'Kurum adını girin.' });
const usernameField = z.string({ error: '3–30 karakter; küçük harf, rakam ve nokta.' }).trim().toLowerCase()
  .regex(/^[a-z0-9.]{3,30}$/, { error: '3–30 karakter; küçük harf, rakam ve nokta.' });
const passwordField = z.string({ error: 'Şifre en az 8 karakter olmalı.' }).min(8, { error: 'Şifre en az 8 karakter olmalı.' });
const phoneField = z.string({ error: 'Geçerli bir cep telefonu girin.' }).transform(digitsOnly)
  .refine((value) => !getPhoneError(value), { error: 'Geçerli bir cep telefonu girin.' });
const optionalPhoneField = z.string().optional().transform((value) => digitsOnly(value ?? ''))
  .refine((value) => !value || !getPhoneError(value), { error: 'Geçerli bir cep telefonu girin.' });

export const loginSchema = z.object({
  username: z.string().optional().transform((value) => (value ?? '').trim().toLowerCase()),
  password: z.string().optional().transform((value) => value ?? ''),
}).superRefine(({ username, password }, ctx) => {
  if (!username || !password) ctx.addIssue({ code: 'custom', message: 'Kullanıcı adı ve şifre boş olamaz.' });
});

export const setupSchema = z.object({
  institutionName: institutionNameField,
  firstName: nameField('Ad'),
  lastName: nameField('Soyad'),
  username: usernameField,
  password: passwordField,
  passwordConfirmation: z.string({ error: 'Şifreler aynı değil.' }),
}).superRefine((values, ctx) => {
  if (values.password !== values.passwordConfirmation) ctx.addIssue({ code: 'custom', path: ['passwordConfirmation'], message: 'Şifreler aynı değil.' });
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string({ error: 'Mevcut şifre hatalı.' }),
  newPassword: passwordField,
  passwordConfirmation: z.string({ error: 'Şifreler aynı değil.' }),
}).superRefine((values, ctx) => {
  if (values.newPassword !== values.passwordConfirmation) ctx.addIssue({ code: 'custom', path: ['passwordConfirmation'], message: 'Şifreler aynı değil.' });
});

export const announcementSchema = z.object({
  title: z.string().optional().transform((value) => (value ?? '').trim())
    .refine((value) => !!value, { error: 'Başlık girin.' }).refine((value) => value.length <= 80, { error: 'En fazla 80 karakter.' }),
  body: z.string().optional().transform((value) => (value ?? '').trim())
    .refine((value) => !!value, { error: 'Mesaj girin.' }).refine((value) => value.length <= 1000, { error: 'En fazla 1000 karakter.' }),
  classroomIds: z.array(z.string()).optional().default([]),
});

export const guardianSchema = z.object({
  firstName: nameField('Ad'),
  lastName: nameField('Soyad'),
  phone: phoneField,
  relationship: z.enum(RELATIONSHIPS, { error: 'Yakınlık seçin.' }),
  sms: z.boolean().optional(),
  linkGuardian: z.string().optional(),
});

export const institutionNameSchema = z.object({ institutionName: institutionNameField });

export const lessonLogSchema = z.object({
  date: z.iso.date({ error: 'Geçerli bir tarih seçin (ileri tarih olamaz).' }),
  classroomId: z.number({ error: 'Sınıf seçin.' }),
  subjectId: z.number({ error: 'Ders seçin.' }),
  lessonNumber: z.number({ error: 'Ders saatini seçin.' }).int().min(1, { error: 'Ders saatini seçin.' }).max(8, { error: 'Ders saatini seçin.' }),
  topic: z.string({ error: 'İşlenen konuyu girin.' }).trim().min(1, { error: 'İşlenen konuyu girin.' }).max(120, { error: 'En fazla 120 karakter.' }),
  notes: z.string().optional().default('').transform((value) => value.trim()).refine((value) => value.length <= 1000, { error: 'En fazla 1000 karakter.' }),
  homework: z.string().optional().default('').transform((value) => value.trim()).refine((value) => value.length <= 500, { error: 'En fazla 500 karakter.' }),
  notifyHomework: z.boolean().optional(),
});

export const periodSchema = z.object({
  name: z.string({ error: 'Dönem adını girin (örn. 2027-2028).' }).trim().min(3, { error: 'Dönem adını girin (örn. 2027-2028).' }).max(60, { error: 'En fazla 60 karakter.' }),
  startDate: z.iso.date({ error: 'Başlangıç tarihini seçin.' }),
  endDate: z.iso.date({ error: 'Bitiş tarihini seçin.' }),
}).superRefine(({ startDate, endDate }, ctx) => {
  if (endDate <= startDate) ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'Bitiş, başlangıçtan sonra olmalı.' });
});

export const periodRolloverSchema = periodSchema.extend({
  copyClassroomIds: z.array(z.string()).optional().default([]),
  leavingStudentIds: z.array(z.string()).optional().default([]),
  confirmed: z.boolean().optional(),
});

export const schoolRenameSchema = z.object({
  name: z
    .string({ error: 'Okul adını girin.' })
    .trim()
    .min(3, { error: 'Okul adı en az 3 harf olmalı.' })
    .max(100, { error: 'Okul adı en fazla 100 karakter olabilir.' }),
});

export const schoolMergeSchema = z.object({
  targetId: z.number({ error: 'Birleştirilecek okulu seçin.' }).int().positive({ error: 'Birleştirilecek okulu seçin.' }),
});

export const studentSchema = z.object({
  studentNumber: z.string({ error: 'Öğrenci numarasını girin.' }).transform(digitsOnly)
    .refine((value) => /^\d{1,6}$/.test(value), { error: 'Öğrenci numarasını girin.' }),
  firstName: nameField('Ad'),
  lastName: nameField('Soyad'),
  nationalId: z.string({ error: 'TC kimlik numarası 11 haneli olmalı.' }).transform(digitsOnly)
    .superRefine((value, ctx) => {
      const error = getNationalIdError(value);
      if (error) ctx.addIssue({ code: 'custom', message: error });
    }),
  // The school combobox submits either an existing school's id or, for a school not in the list, its typed name.
  schoolId: z.number().int().positive().optional(),
  newSchool: z.string().trim().max(100, { error: 'Okul adı en fazla 100 karakter olabilir.' }).optional(),
  classroomId: z.number({ error: 'Sınıf seçin.' }),
  address: z.string({ error: 'Adres en az 10 karakter olmalı.' }).trim().min(10, { error: 'Adres en az 10 karakter olmalı.' }).max(300, { error: 'Adres en fazla 300 karakter olabilir.' }),
  parentStatus: z.enum(PARENT_STATUSES, { error: 'Anne-baba durumunu seçin.' }),
}).superRefine((value, ctx) => {
  if (!value.schoolId && !value.newSchool) ctx.addIssue({ code: 'custom', path: ['schoolId'], message: 'Öğrencinin gittiği okulu seçin ya da yazın.' });
  else if (!value.schoolId && value.newSchool && value.newSchool.length < 3) ctx.addIssue({ code: 'custom', path: ['schoolId'], message: 'Okul adı en az 3 harf olmalı.' });
});

export function userSchema(id: number | null, isSelf: boolean) {
  return z.object({
    firstName: nameField('Ad'),
    lastName: nameField('Soyad'),
    username: usernameField,
    phone: optionalPhoneField,
    role: z.string().optional(),
    password: z.string().optional().default(''),
    isActive: z.boolean().optional(),
  }).superRefine((values, ctx) => {
    if (!isSelf && values.role !== 'admin' && values.role !== 'teacher') {
      ctx.addIssue({ code: 'custom', path: ['role'], message: 'Rol seçin.' });
    }
    if ((!id || values.password) && values.password.length < 8) {
      ctx.addIssue({ code: 'custom', path: ['password'], message: 'Şifre en az 8 karakter olmalı.' });
    }
  });
}

export const attendanceSchema = z.object({}).catchall(z.string());

const templateNameField = z.string({ error: 'Şablon adını girin (küçük harf, rakam, alt çizgi).' }).trim()
  .regex(/^[a-z0-9_]{1,512}$/, { error: 'Yalnızca küçük harf, rakam ve alt çizgi (örn. devamsizlik_bildirimi).' });

/**
 * WhatsApp Cloud API ayarları. Erişim anahtarı boş bırakılırsa kayıtlı olan korunur;
 * hiç kayıtlı anahtar yoksa zorunluluğu eylem kontrol eder.
 */
export const whatsappSettingsSchema = z.object({
  accessToken: z.string().trim().optional()
    .refine((value) => !value || /^\S{20,}$/.test(value), { error: 'Anahtar boşluksuz ve en az 20 karakter olmalı. Meta\'dan kopyalayıp yapıştırın.' }),
  phoneNumberId: z.string({ error: 'Telefon numarası kimliğini girin.' }).trim()
    .regex(/^\d{5,25}$/, { error: 'Telefon numarası kimliği yalnızca rakamdan oluşur (telefon numarasının kendisi değil).' }),
  businessAccountId: z.string().trim().optional()
    .refine((value) => !value || /^\d{5,25}$/.test(value), { error: 'İşletme hesabı kimliği yalnızca rakamdan oluşur.' }),
  templateLanguage: z.string({ error: 'Şablon dilini girin (örn. tr).' }).trim()
    .regex(/^[a-z]{2,3}(_[A-Z]{2})?$/, { error: 'Dil kodu örn. tr veya en_US olmalı.' }),
  absenceTemplate: templateNameField,
  announcementTemplate: templateNameField,
  homeworkTemplate: templateNameField,
  apiVersion: z.string({ error: 'API sürümünü girin (örn. v27.0).' }).trim()
    .regex(/^v\d{1,3}\.\d$/, { error: 'API sürümü örn. v27.0 biçiminde olmalı.' }),
});
