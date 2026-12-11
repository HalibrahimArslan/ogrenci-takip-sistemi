import 'server-only';
import { queryOne } from './db';
import { toInternationalPhone } from './sms';
import { NOTIFICATION_TYPE_LABELS } from './labels';

/**
 * WhatsApp Business (Meta Cloud API) ile onaylı şablon mesajı gönderimi.
 * Ayarlar `whatsapp_settings` tablosundadır; yönetici Kurum → WhatsApp ayarları (/admin/whatsapp) ekranından girer.
 * Ayarlı değilse uygulama sms: bağlantısıyla telefonun mesaj uygulamasını açmaya geri döner.
 * Erişim anahtarı (token) yalnızca sunucuda kullanılır; istemciye yalnızca maskeli hali gider.
 */

/** Yalnızca yerel test için (sahte sunucu). Varsayılan Meta Graph API. Kimlik bilgisi değildir. */
const GRAPH_API_ADDRESS = process.env.WHATSAPP_API_BASE ?? 'https://graph.facebook.com';
const REQUEST_TIMEOUT_MS = 15_000;

export type TemplateType = 'absence' | 'announcement' | 'homework';

export interface WhatsAppConfig {
  accessToken: string;
  phoneNumberId: string;
  businessAccountId: string | null;
  apiVersion: string;
  templateLanguage: string;
  templates: Record<TemplateType, string>;
}

type SettingsRow = {
  accessToken: string;
  phoneNumberId: string;
  businessAccountId: string | null;
  apiVersion: string;
  templateLanguage: string;
  absenceTemplate: string;
  announcementTemplate: string;
  homeworkTemplate: string;
  updatedAt: string;
};

function readSettings(): SettingsRow | undefined {
  return queryOne<SettingsRow>('SELECT * FROM whatsapp_settings WHERE id = 1');
}

/** Kayıtlı ayarlar; anahtar veya telefon numarası kimliği yoksa null (WhatsApp ayarlı değil). */
export function getWhatsAppConfig(): WhatsAppConfig | null {
  const s = readSettings();
  if (!s?.accessToken || !s.phoneNumberId) return null;
  return {
    accessToken: s.accessToken,
    phoneNumberId: s.phoneNumberId,
    businessAccountId: s.businessAccountId || null,
    apiVersion: s.apiVersion,
    templateLanguage: s.templateLanguage,
    templates: { absence: s.absenceTemplate, announcement: s.announcementTemplate, homework: s.homeworkTemplate },
  };
}

export function isWhatsAppEnabled(): boolean {
  return getWhatsAppConfig() !== null;
}

/** "••••abcd": anahtarın yalnızca son 4 karakteri. */
export function maskToken(token: string): string {
  return `••••${token.slice(-4)}`;
}

/** Ayar ekranı için: anahtar hariç her şey, anahtarın yalnızca maskeli hali. İstemciye bu gönderilir. */
export function getWhatsAppSettingsForDisplay() {
  const s = readSettings();
  if (!s) return null;
  return {
    tokenHint: s.accessToken ? maskToken(s.accessToken) : null,
    phoneNumberId: s.phoneNumberId,
    businessAccountId: s.businessAccountId ?? '',
    apiVersion: s.apiVersion,
    templateLanguage: s.templateLanguage,
    absenceTemplate: s.absenceTemplate,
    announcementTemplate: s.announcementTemplate,
    homeworkTemplate: s.homeworkTemplate,
    updatedAt: s.updatedAt,
  };
}

export type WhatsAppSettingsDisplay = NonNullable<ReturnType<typeof getWhatsAppSettingsForDisplay>>;

// ---------- Meta hata kodları → sade Türkçe ----------

type GraphError = { message?: string; code?: number; error_subcode?: number; error_data?: { details?: string } };

/** Bu hatalarda sonraki alıcılara da gönderilemez; toplu gönderim durdurulur. */
const FATAL_CODES = new Set([0, 3, 10, 190, 200, 131031, 131042, 132000, 132001, 132005, 132007, 132012, 132015, 132016, 133010, 368]);

const ERROR_MESSAGES: Record<number, string> = {
  0: 'Erişim anahtarı geçersiz.',
  3: 'Uygulamanın bu işlem için izni yok.',
  10: 'Erişim anahtarının gerekli izni yok (whatsapp_business_messaging).',
  190: 'Erişim anahtarı geçersiz veya süresi dolmuş. Yeni kalıcı anahtar girin.',
  200: 'Erişim anahtarının bu hesap için izni yok.',
  4: 'Meta istek sınırı aşıldı. Biraz sonra tekrar deneyin.',
  80007: 'Meta istek sınırı aşıldı. Biraz sonra tekrar deneyin.',
  130429: 'Saniyedeki mesaj sınırı aşıldı. Biraz sonra tekrar deneyin.',
  131056: 'Bu numaraya kısa sürede çok mesaj gönderildi. Biraz sonra tekrar deneyin.',
  131026: 'Veli numarası WhatsApp kullanmıyor veya mesajı alamıyor.',
  131047: 'Serbest mesaj gönderilemez; onaylı şablon gerekli.',
  131049: 'Meta bu mesajı iletmedi (aynı kişiye çok sayıda pazarlama mesajı).',
  131031: 'WhatsApp Business hesabı kilitli veya askıya alınmış.',
  131042: 'Meta ödeme yönteminde sorun var (WhatsApp Yöneticisi → Ödeme ayarları).',
  131008: 'Şablon parametresi eksik.',
  131009: 'Şablon parametresi geçersiz.',
  132000: 'Şablondaki parametre sayısı uygulamanınkiyle uyuşmuyor. Şablon metnini docs/WHATSAPP.md ile karşılaştırın.',
  132001: 'Şablon bulunamadı veya bu dilde onaylı değil. Şablon adını ve dilini kontrol edin.',
  132005: 'Parametreler eklenince şablon metni çok uzun oluyor.',
  132007: 'Şablon içeriği Meta politikasına uymuyor.',
  132012: 'Şablon parametre biçimi uyuşmuyor.',
  132015: 'Şablon duraklatıldı (düşük kalite puanı).',
  132016: 'Şablon devre dışı bırakıldı.',
  133010: 'Telefon numarası WhatsApp Cloud API\'ye kayıtlı değil.',
  368: 'WhatsApp hesabı politika ihlali nedeniyle geçici olarak engellendi.',
};

const UNKNOWN_OBJECT = 'Kimlik numarası hatalı ya da erişim anahtarının bu kayda erişimi yok. Telefon numarası ve işletme hesabı kimliklerini kontrol edin.';

export type GraphFailure = { error: string; fatal: boolean };

function describeGraphError(data: { error?: GraphError } | null, status: number): GraphFailure {
  const e = data?.error;
  if (!e) {
    if (status === 401) return { error: ERROR_MESSAGES[190], fatal: true };
    return { error: `Meta yanıtı anlaşılamadı (HTTP ${status}).`, fatal: status >= 500 ? false : true };
  }
  const code = e.code ?? -1;
  // 100/33: kimlik (telefon numarası veya işletme hesabı) yok ya da anahtarın ona erişimi yok.
  if (code === 100 && e.error_subcode === 33) return { error: `${UNKNOWN_OBJECT} (kod 100)`, fatal: true };
  const known = ERROR_MESSAGES[code];
  const detail = [e.error_data?.details, e.message].find(Boolean);
  return {
    error: known ? `${known} (kod ${code})` : `${detail ?? 'Bilinmeyen hata'} (kod ${code})`,
    fatal: FATAL_CODES.has(code),
  };
}

function describeNetworkError(e: unknown): GraphFailure {
  if (e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError')) {
    return { error: 'Meta\'ya ulaşılamadı (zaman aşımı). İnternet bağlantısını kontrol edin.', fatal: true };
  }
  return { error: `Meta'ya ulaşılamadı: ${e instanceof Error ? e.message : String(e)}`, fatal: true };
}

async function callGraph<T>(config: WhatsAppConfig, path: string, init?: { method: 'POST'; body: unknown }): Promise<{ ok: true; data: T } | ({ ok: false } & GraphFailure)> {
  try {
    const response = await fetch(`${GRAPH_API_ADDRESS}/${config.apiVersion}/${path}`, {
      method: init?.method ?? 'GET',
      headers: { Authorization: `Bearer ${config.accessToken}`, ...(init ? { 'Content-Type': 'application/json' } : {}) },
      body: init ? JSON.stringify(init.body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const data = (await response.json().catch(() => null)) as (T & { error?: GraphError }) | null;
    if (response.ok && data && !data.error) return { ok: true, data };
    return { ok: false, ...describeGraphError(data, response.status) };
  } catch (e) {
    return { ok: false, ...describeNetworkError(e) };
  }
}

// ---------- Gönderim ----------

export type DeliveryResult = { success: true; messageId: string } | ({ success: false } & GraphFailure);

/**
 * Şablondaki {{1}}, {{2}}... yerlerine sırasıyla `parameters` yazılır.
 * Şablonlar Meta panelinde bu sırayla oluşturulmalıdır (bkz. docs/WHATSAPP.md).
 * `fatal` hatada (anahtar, şablon, hesap) sonraki alıcılara da gönderilemez.
 */
export async function sendTemplate(config: WhatsAppConfig, phone: string, type: TemplateType, parameters: string[]): Promise<DeliveryResult> {
  const result = await callGraph<{ messages?: { id: string }[] }>(config, `${encodeURIComponent(config.phoneNumberId)}/messages`, {
    method: 'POST',
    body: {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: toInternationalPhone(phone),
      type: 'template',
      template: {
        name: config.templates[type],
        language: { code: config.templateLanguage },
        components: [{ type: 'body', parameters: parameters.map((text) => ({ type: 'text', text })) }],
      },
    },
  });
  if (!result.ok) return { success: false, error: result.error, fatal: result.fatal };
  const messageId = result.data.messages?.[0]?.id;
  return messageId ? { success: true, messageId } : { success: false, error: 'Meta mesaj kimliği döndürmedi.', fatal: false };
}

// ---------- Bağlantı testi (yalnızca okuma; mesaj göndermez) ----------

export type ConnectionCheck = {
  success: boolean;
  /** Tek satırlık sonuç. */
  message: string;
  /** Ek bilgi veya uyarılar (şablon durumu vb.). */
  details: string[];
};

const TEMPLATE_LABELS: Record<TemplateType, string> = NOTIFICATION_TYPE_LABELS;
const TEMPLATE_STATUS_LABELS: Record<string, string> = {
  APPROVED: 'onaylı', PENDING: 'onay bekliyor', REJECTED: 'reddedildi', PAUSED: 'duraklatıldı', DISABLED: 'devre dışı', IN_APPEAL: 'itirazda',
};
const QUALITY_LABELS: Record<string, string> = { GREEN: 'yüksek', YELLOW: 'orta', RED: 'düşük' };

/**
 * Kayıtlı bilgilerle Meta'dan telefon numarası bilgisini okur; işletme hesabı kimliği varsa şablonların
 * onay durumunu da kontrol eder. Hiçbir veliye mesaj göndermez.
 */
export async function checkWhatsAppConnection(config: WhatsAppConfig): Promise<ConnectionCheck> {
  const phone = await callGraph<{ display_phone_number?: string; verified_name?: string; quality_rating?: string; name_status?: string }>(
    config,
    `${encodeURIComponent(config.phoneNumberId)}?fields=display_phone_number,verified_name,quality_rating,name_status`,
  );
  if (!phone.ok) return { success: false, message: `Bağlantı kurulamadı. ${phone.error}`, details: [] };

  const { display_phone_number: number, verified_name: name, quality_rating: quality } = phone.data;
  const details: string[] = [];
  if (quality && QUALITY_LABELS[quality]) details.push(`Numara kalite puanı: ${QUALITY_LABELS[quality]}.`);

  let success = true;
  if (config.businessAccountId) {
    const list = await callGraph<{ data?: { name: string; language: string; status: string }[] }>(
      config,
      `${encodeURIComponent(config.businessAccountId)}/message_templates?fields=name,language,status&limit=200`,
    );
    if (!list.ok) {
      success = false;
      details.push(`Şablonlar okunamadı: ${list.error} İşletme hesabı kimliğini kontrol edin.`);
    } else {
      const templates = list.data.data ?? [];
      for (const type of Object.keys(TEMPLATE_LABELS) as TemplateType[]) {
        const name = config.templates[type];
        const match = templates.find((t) => t.name === name && t.language === config.templateLanguage);
        if (!match) {
          success = false;
          details.push(`${TEMPLATE_LABELS[type]} şablonu (${name}, ${config.templateLanguage}) bulunamadı.`);
        } else if (match.status !== 'APPROVED') {
          success = false;
          details.push(`${TEMPLATE_LABELS[type]} şablonu (${name}) ${TEMPLATE_STATUS_LABELS[match.status] ?? match.status}.`);
        } else {
          details.push(`${TEMPLATE_LABELS[type]} şablonu (${name}) onaylı.`);
        }
      }
    }
  } else {
    details.push('İşletme hesabı kimliği girilmediği için şablonların onay durumu kontrol edilmedi.');
  }

  const who = [name, number].filter(Boolean).join(' · ') || config.phoneNumberId;
  return {
    success,
    message: success ? `Bağlantı başarılı: ${who}.` : `Numaraya bağlanıldı (${who}), ancak şablonlarda sorun var.`,
    details,
  };
}
