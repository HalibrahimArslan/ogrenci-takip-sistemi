import { AnnouncementForm } from '@/components/AnnouncementForm';
import { EmptyState, PageHeader } from '@/components/ui';
import { requireUser, getInstitutionName } from '@/lib/session';
import { listAuthorizedClassrooms } from '@/lib/queries';
import { isWhatsAppEnabled } from '@/lib/whatsapp';

export const metadata = { title: 'Yeni duyuru' };

export default async function NewAnnouncementPage() {
  const k = await requireUser();
  const s = listAuthorizedClassrooms(k);
  return (
    <div>
      <PageHeader title="Yeni duyuru" backHref="/announcements" />
      {s.length === 0 && k.role !== 'admin' ? (
        <EmptyState message="Size atanmış sınıf yok. Kurum yöneticinize başvurun." />
      ) : (
        <AnnouncementForm classrooms={s} isAdmin={k.role === 'admin'} institutionName={getInstitutionName() ?? ''} whatsappEnabled={isWhatsAppEnabled()} />
      )}
    </div>
  );
}
