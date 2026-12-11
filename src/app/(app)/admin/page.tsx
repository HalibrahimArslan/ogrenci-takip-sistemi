import { Card, PageHeader, ListRow, Icon, type IconName } from '@/components/ui';
import { requireAdmin } from '@/lib/session';
import { isWhatsAppEnabled } from '@/lib/whatsapp';

export const metadata = { title: 'Kurum' };

const MENU: { href: string; title: string; subtitle: string; icon: IconName }[] = [
  { href: '/admin/student-status', title: 'Öğrenci durumu', subtitle: 'Tüm öğrenciler, devam oranları', icon: 'users' },
  { href: '/admin/periods', title: 'Dönemler', subtitle: 'Aktif dönem, yeni döneme geçiş, arşiv', icon: 'book' },
  { href: '/admin/classes', title: 'Sınıflar', subtitle: 'Sınıf ekle, sınıf öğretmeni ata', icon: 'building' },
  { href: '/admin/schools', title: 'Okullar', subtitle: 'Okul adlarını düzelt, birleştir', icon: 'building' },
  { href: '/admin/teachers',title: 'Öğretmenler', subtitle: 'Hesap aç, şifre sıfırla', icon: 'users' },
  { href: '/admin/subjects', title: 'Dersler', subtitle: 'Matematik, Türkçe…', icon: 'book' },
  { href: '/admin/notifications', title: 'Bildirim geçmişi', subtitle: 'WhatsApp ve SMS kayıtları', icon: 'message' },
  { href: '/admin/settings', title: 'Kurum ayarları', subtitle: 'Kurum adı, WhatsApp durumu', icon: 'graduationCap' },
  { href: '/profile', title: 'Profilim', subtitle: 'Şifre değiştir, çıkış', icon: 'user' },
];

export default async function InstitutionPage() {
  await requireAdmin();
  return (
    <div>
      <PageHeader title="Kurum yönetimi" subtitle={isWhatsAppEnabled() ? 'Veli bildirimleri: WhatsApp Business' : 'Veli bildirimleri: SMS bağlantısı (WhatsApp ayarlı değil)'} />
      <Card className="grid gap-px overflow-hidden bg-divider md:grid-cols-2 [&>div]:border-b-0 [&>div]:bg-white">
        {MENU.map((m) => (
          <ListRow key={m.href} href={m.href} title={m.title} subtitle={m.subtitle} leading={<Icon name={m.icon} className="size-5 shrink-0 text-primary" />} />
        ))}
      </Card>
    </div>
  );
}
