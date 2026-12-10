import { Card, PageHeader, ListRow, Icon, type IconName } from '@/components/ui';
import { yoneticiGerekli } from '@/lib/oturum';
import { whatsappAcik } from '@/lib/whatsapp';

export const metadata = { title: 'Kurum' };

const MENU: { href: string; title: string; subtitle: string; icon: IconName }[] = [
  { href: '/kurum/ogrenci-durumu', title: 'Öğrenci durumu', subtitle: 'Tüm öğrenciler, devam oranları', icon: 'users' },
  { href: '/kurum/donemler', title: 'Dönemler', subtitle: 'Aktif dönem, yeni döneme geçiş, arşiv', icon: 'book' },
  { href: '/kurum/siniflar', title: 'Sınıflar', subtitle: 'Sınıf ekle, sınıf öğretmeni ata', icon: 'building' },
  { href: '/kurum/ogretmenler', title: 'Öğretmenler', subtitle: 'Hesap aç, şifre sıfırla', icon: 'users' },
  { href: '/kurum/dersler', title: 'Dersler', subtitle: 'Matematik, Türkçe…', icon: 'book' },
  { href: '/kurum/bildirimler', title: 'Bildirim geçmişi', subtitle: 'WhatsApp ve SMS kayıtları', icon: 'message' },
  { href: '/kurum/ayarlar', title: 'Kurum ayarları', subtitle: 'Kurum adı, WhatsApp durumu', icon: 'graduationCap' },
  { href: '/profil', title: 'Profilim', subtitle: 'Şifre değiştir, çıkış', icon: 'user' },
];

export default async function InstitutionPage() {
  await yoneticiGerekli();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Kurum yönetimi" subtitle={whatsappAcik() ? 'Veli bildirimleri: WhatsApp Business' : 'Veli bildirimleri: SMS bağlantısı (WhatsApp ayarlı değil)'} />
      <Card className="overflow-hidden">
        {MENU.map((m) => (
          <ListRow key={m.href} href={m.href} title={m.title} subtitle={m.subtitle} leading={<Icon name={m.icon} className="size-5 shrink-0 text-primary" />} />
        ))}
      </Card>
    </div>
  );
}
