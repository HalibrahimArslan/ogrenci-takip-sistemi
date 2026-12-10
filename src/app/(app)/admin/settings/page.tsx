import { InstitutionNameForm } from '@/components/InstitutionNameForm';
import { Notice, Section, Card, PageHeader } from '@/components/ui';
import { kurumAdi, yoneticiGerekli } from '@/lib/session';
import { whatsappAcik } from '@/lib/whatsapp';

export const metadata = { title: 'Kurum ayarları' };

export default async function InstitutionSettingsPage() {
  await yoneticiGerekli();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Kurum ayarları" backHref="/admin" />
      <Card className="p-4">
        <InstitutionNameForm name={kurumAdi() ?? ''} />
      </Card>
      <Section title="Veli bildirimleri" />
      {whatsappAcik() ? (
        <Notice tone="success">WhatsApp Business bağlı. Bildirimler onaylı şablonlarla otomatik gönderilir.</Notice>
      ) : (
        <Notice tone="warning">
          WhatsApp Business ayarlı değil; bildirimler telefonun mesaj uygulaması açılarak gönderilir. Otomatik gönderim için sunucudaki .env dosyasına WhatsApp
          bilgilerini girin (kurulum: docs/WHATSAPP.md).
        </Notice>
      )}
      <Section title="KVKK" />
      <Notice>
        TC kimlik no, adres ve aile durumu kişisel veridir; yalnızca yöneticiler görür. Veritabanı dosyasının (data/ogrenci-takip.db) düzenli yedeğini alın ve sunucuya
        erişimi sınırlayın.
      </Notice>
    </div>
  );
}
