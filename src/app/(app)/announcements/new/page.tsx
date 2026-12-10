import { AnnouncementForm } from '@/components/AnnouncementForm';
import { EmptyState, PageHeader } from '@/components/ui';
import { kullaniciGerekli, kurumAdi } from '@/lib/session';
import { yetkiliSiniflar } from '@/lib/queries';
import { whatsappAcik } from '@/lib/whatsapp';

export const metadata = { title: 'Yeni duyuru' };

export default async function NewAnnouncementPage() {
  const k = await kullaniciGerekli();
  const s = yetkiliSiniflar(k);
  return (
    <div className="max-w-3xl">
      <PageHeader title="Yeni duyuru" backHref="/announcements" />
      {s.length === 0 && k.rol !== 'yonetici' ? (
        <EmptyState message="Size atanmış sınıf yok. Kurum yöneticinize başvurun." />
      ) : (
        <AnnouncementForm classrooms={s} isAdmin={k.rol === 'yonetici'} institutionName={kurumAdi() ?? ''} whatsappEnabled={whatsappAcik()} />
      )}
    </div>
  );
}
