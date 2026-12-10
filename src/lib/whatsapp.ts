import 'server-only';
import { uluslararasi } from './sms';

/**
 * WhatsApp Business (Meta Cloud API) ile onaylı şablon mesajı gönderimi.
 * Ayarlar .env dosyasından okunur (bkz. .env.example). Ayarlı değilse uygulama
 * sms: bağlantısıyla telefonun mesaj uygulamasını açmaya geri döner.
 */
const AYAR = {
  token: process.env.WHATSAPP_TOKEN ?? '',
  telefonNumarasiId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? '',
  surum: process.env.WHATSAPP_API_VERSION ?? 'v27.0',
  // Yalnızca yerel test için değiştirilir (sahte sunucu); varsayılan Meta Graph API.
  adres: process.env.WHATSAPP_API_BASE ?? 'https://graph.facebook.com',
  dil: process.env.WHATSAPP_TEMPLATE_LANG ?? 'tr',
  sablonlar: {
    devamsizlik: process.env.WHATSAPP_TEMPLATE_DEVAMSIZLIK ?? 'devamsizlik_bildirimi',
    duyuru: process.env.WHATSAPP_TEMPLATE_DUYURU ?? 'kurum_duyurusu',
    odev: process.env.WHATSAPP_TEMPLATE_ODEV ?? 'odev_bildirimi',
  },
};

export type SablonTuru = keyof typeof AYAR.sablonlar;

export function whatsappAcik(): boolean {
  return Boolean(AYAR.token && AYAR.telefonNumarasiId);
}

export type GonderimSonucu = { tamam: true; mesajId: string } | { tamam: false; hata: string };

/**
 * Şablondaki {{1}}, {{2}}... yerlerine sırasıyla `parametreler` yazılır.
 * Şablonlar Meta panelinde bu sırayla oluşturulmalıdır (bkz. docs/WHATSAPP.md).
 */
export async function sablonGonder(telefon: string, tur: SablonTuru, parametreler: string[]): Promise<GonderimSonucu> {
  if (!whatsappAcik()) return { tamam: false, hata: 'WhatsApp ayarlı değil.' };
  try {
    const yanit = await fetch(`${AYAR.adres}/${AYAR.surum}/${AYAR.telefonNumarasiId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${AYAR.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: uluslararasi(telefon),
        type: 'template',
        template: {
          name: AYAR.sablonlar[tur],
          language: { code: AYAR.dil },
          components: [{ type: 'body', parameters: parametreler.map((text) => ({ type: 'text', text })) }],
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const veri = (await yanit.json().catch(() => ({}))) as {
      messages?: { id: string }[];
      error?: { message?: string; code?: number };
    };
    if (yanit.ok && veri.messages?.[0]?.id) return { tamam: true, mesajId: veri.messages[0].id };
    const hata = veri.error ? `${veri.error.message ?? 'Hata'} (kod ${veri.error.code ?? yanit.status})` : `HTTP ${yanit.status}`;
    return { tamam: false, hata };
  } catch (e) {
    return { tamam: false, hata: e instanceof Error ? e.message : String(e) };
  }
}
