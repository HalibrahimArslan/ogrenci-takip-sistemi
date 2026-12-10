import { InstitutionNameForm } from '@/components/InstitutionNameForm';
import { Notice, Section, Card, PageHeader } from '@/components/ui';
import { getInstitutionName, requireAdmin } from '@/lib/session';
import { isWhatsAppEnabled } from '@/lib/whatsapp';

export const metadata = { title: 'Kurum ayarları' };

export default async function InstitutionSettingsPage() {
  await requireAdmin();
  return (
    <div>
      <PageHeader title="Kurum ayarları" backHref="/admin" />
      <Card className="p-4">
        <InstitutionNameForm name={getInstitutionName() ?? ''} />
      </Card>
      <Section title="Veli bildirimleri" />
      {isWhatsAppEnabled() ? (
        <Notice tone="success">WhatsApp Business bağlı. Bildirimler onaylı şablonlarla otomatik gönderilir.</Notice>
      ) : (
        <Notice tone="warning">
          WhatsApp bağlı değil. Veli mesajları telefonunuzun mesaj uygulaması açılarak gönderilir. Mesajların otomatik gitmesini istiyorsanız
          WhatsApp kurulumu için teknik destek alın.
        </Notice>
      )}
      <Section title="KVKK" />
      <Notice>
        TC kimlik no, adres ve aile durumu kişisel veridir; yalnızca yöneticiler görür. Kayıtların düzenli yedeğinin alındığından ve uygulamanın
        kurulu olduğu bilgisayara yalnızca yetkili kişilerin eriştiğinden emin olun.
      </Notice>
    </div>
  );
}
