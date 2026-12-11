import { ConfirmButton } from '@/components/ConfirmButton';
import { WhatsAppSettingsForm } from '@/components/WhatsAppSettingsForm';
import { Card, Notice, PageHeader, Section } from '@/components/ui';
import { removeWhatsAppSettings } from '@/lib/actions/institution';
import { formatDateTime } from '@/lib/date';
import { requireAdmin } from '@/lib/session';
import { getWhatsAppSettingsForDisplay, isWhatsAppEnabled } from '@/lib/whatsapp';
import { WhatsAppTestButton } from './WhatsAppTestButton';

export const metadata = { title: 'WhatsApp ayarları' };

export default async function WhatsAppSettingsPage() {
  await requireAdmin();
  // Erişim anahtarı bu sayfaya hiç gelmez; yalnızca son 4 karakteri (tokenHint).
  const settings = getWhatsAppSettingsForDisplay();
  const enabled = isWhatsAppEnabled();
  return (
    <div>
      <PageHeader title="WhatsApp ayarları" subtitle="Veli bildirimleri için WhatsApp Business (Meta Cloud API)" backHref="/admin/settings" />
      <div className="mb-3">
        {enabled ? (
          <Notice tone="success">
            WhatsApp bağlı. Veli bildirimleri onaylı şablonlarla otomatik gönderilir.
            {settings ? ` Son değişiklik: ${formatDateTime(settings.updatedAt)}.` : null}
          </Notice>
        ) : (
          <Notice tone="warning">
            WhatsApp bağlı değil. Veli mesajları telefonun mesaj uygulaması açılarak gönderilir. Meta&apos;dan aldığınız bilgileri aşağıya girin.
          </Notice>
        )}
      </div>
      <Card className="p-4">
        <WhatsAppSettingsForm settings={settings} />
      </Card>

      <Section title="Bağlantı testi" />
      <Card className="space-y-3 p-4">
        <p className="text-sm text-muted">Kayıtlı bilgilerle Meta&apos;dan numara bilgisi okunur. Hiçbir veliye mesaj gönderilmez.</p>
        <WhatsAppTestButton />
      </Card>

      {settings ? (
        <>
          <Section title="Bağlantıyı kaldır" />
          <Card className="space-y-3 p-4">
            <p className="text-sm text-muted">Kayıtlı anahtar ve kimlikler silinir; veli mesajları yeniden telefonun mesaj uygulamasıyla gönderilir.</p>
            <ConfirmButton action={removeWhatsAppSettings} question="WhatsApp bağlantısı kaldırılsın mı? Kayıtlı anahtar silinir." className="btn-danger">
              WhatsApp bağlantısını kaldır
            </ConfirmButton>
          </Card>
        </>
      ) : null}
    </div>
  );
}
