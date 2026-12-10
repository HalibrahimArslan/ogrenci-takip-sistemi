import { notFound } from 'next/navigation';
import { UserForm } from '@/components/UserForm';
import { PageHeader } from '@/components/ui';
import { yoneticiGerekli } from '@/lib/session';
import { kullanicilar } from '@/lib/queries';

export const metadata = { title: 'Kullanıcı' };

export default async function EditTeacherPage({ params }: PageProps<'/admin/teachers/[id]'>) {
  const ben = await yoneticiGerekli();
  const id = Number((await params).id);
  const k = kullanicilar().find((x) => x.id === id);
  if (!k) notFound();
  return (
    <div className="max-w-3xl">
      <PageHeader title={`${k.ad} ${k.soyad}`} subtitle={k.rol === 'yonetici' ? 'Yönetici' : 'Öğretmen'} backHref="/admin/teachers" />
      <UserForm user={k} isSelf={k.id === ben.id} />
    </div>
  );
}
