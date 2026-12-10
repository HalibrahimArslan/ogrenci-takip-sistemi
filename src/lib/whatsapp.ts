import 'server-only';
import { toInternationalPhone } from './sms';

/**
 * WhatsApp Business (Meta Cloud API) ile onaylı şablon mesajı gönderimi.
 * Ayarlar .env dosyasından okunur (bkz. .env.example). Ayarlı değilse uygulama
 * sms: bağlantısıyla telefonun mesaj uygulamasını açmaya geri döner.
 */
const CONFIG = {
  token: process.env.WHATSAPP_TOKEN ?? '',
  phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? '',
  version: process.env.WHATSAPP_API_VERSION ?? 'v27.0',
  // Yalnızca yerel test için değiştirilir (sahte sunucu); varsayılan Meta Graph API.
  address: process.env.WHATSAPP_API_BASE ?? 'https://graph.facebook.com',
  language: process.env.WHATSAPP_TEMPLATE_LANG ?? 'tr',
  templates: {
    absence: process.env.WHATSAPP_TEMPLATE_ABSENCE ?? 'devamsizlik_bildirimi',
    announcement: process.env.WHATSAPP_TEMPLATE_ANNOUNCEMENT ?? 'kurum_duyurusu',
    homework: process.env.WHATSAPP_TEMPLATE_HOMEWORK ?? 'odev_bildirimi',
  },
};

export type TemplateType = keyof typeof CONFIG.templates;

export function isWhatsAppEnabled(): boolean {
  return Boolean(CONFIG.token && CONFIG.phoneNumberId);
}

export type DeliveryResult = { success: true; messageId: string } | { success: false; error: string };

/**
 * Şablondaki {{1}}, {{2}}... yerlerine sırasıyla `parametreler` yazılır.
 * Şablonlar Meta panelinde bu sırayla oluşturulmalıdır (bkz. docs/WHATSAPP.md).
 */
export async function sendTemplate(phone: string, type: TemplateType, parameters: string[]): Promise<DeliveryResult> {
  if (!isWhatsAppEnabled()) return { success: false, error: 'WhatsApp ayarlı değil.' };
  try {
    const response = await fetch(`${CONFIG.address}/${CONFIG.version}/${CONFIG.phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CONFIG.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: toInternationalPhone(phone),
        type: 'template',
        template: {
          name: CONFIG.templates[type],
          language: { code: CONFIG.language },
          components: [{ type: 'body', parameters: parameters.map((text) => ({ type: 'text', text })) }],
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await response.json().catch(() => ({}))) as {
      messages?: { id: string }[];
      error?: { message?: string; code?: number };
    };
    if (response.ok && data.messages?.[0]?.id) return { success: true, messageId: data.messages[0].id };
    const error = data.error ? `${data.error.message ?? 'Hata'} (kod ${data.error.code ?? response.status})` : `HTTP ${response.status}`;
    return { success: false, error };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}
