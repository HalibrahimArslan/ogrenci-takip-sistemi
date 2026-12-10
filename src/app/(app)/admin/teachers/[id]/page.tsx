import { notFound } from 'next/navigation';
import { UserForm } from '@/components/UserForm';
import { PageHeader } from '@/components/ui';
import { requireAdmin } from '@/lib/session';
import { listUsers } from '@/lib/queries';

export const metadata = { title: 'Kullanıcı' };

export default async function EditTeacherPage({ params }: PageProps<'/admin/teachers/[id]'>) {
  const isOwnAccount = await requireAdmin();
  const id = Number((await params).id);
  const k = listUsers().find((x) => x.id === id);
  if (!k) notFound();
  return (
    <div>
      <PageHeader title={`${k.firstName} ${k.lastName}`} subtitle={k.role === 'admin' ? 'Yönetici' : 'Öğretmen'} backHref="/admin/teachers" />
      <UserForm user={k} isSelf={k.id === isOwnAccount.id} />
    </div>
  );
}
