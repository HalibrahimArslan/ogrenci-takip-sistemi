import { InstitutionNameForm } from '@/components/InstitutionNameForm';
import { Notice, Section, Card, PageHeader, ListRow, Icon } from '@/components/ui';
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
      <Card className="overflow-hidden">
        <ListRow
          href="/admin/whatsapp"
          title="WhatsApp ayarları"
          subtitle={
            isWhatsAppEnabled()
              ? 'Bağlı: bildirimler onaylı şablonlarla otomatik gönderilir.'
              : 'Bağlı değil: mesajlar telefonun mesaj uygulamasıyla gönderilir. Kurmak için dokunun.'
          }
          leading={<Icon name="message" className="size-5 shrink-0 text-primary" />}
        />
      </Card>
      <Section title="KVKK" />
      <Notice>
        TC kimlik no, adres ve aile durumu kişisel veridir; yalnızca yöneticiler görür. Kayıtların düzenli yedeğinin alındığından ve uygulamanın
        kurulu olduğu bilgisayara yalnızca yetkili kişilerin eriştiğinden emin olun.
      </Notice>
    </div>
  );
}
