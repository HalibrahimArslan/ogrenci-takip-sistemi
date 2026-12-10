import { UserForm } from '@/components/UserForm';
import { Notice, PageHeader } from '@/components/ui';
import { yoneticiGerekli } from '@/lib/session';

export const metadata = { title: 'Yeni öğretmen' };

export default async function NewTeacherPage() {
  await yoneticiGerekli();
  return (
    <div>
      <PageHeader title="Yeni öğretmen" backHref="/admin/teachers" />
      <div className="mb-3">
        <Notice>Öğretmen bu kullanıcı adı ve şifreyle kendi telefonundan veya bilgisayarından giriş yapar.</Notice>
      </div>
      <UserForm isSelf={false} />
    </div>
  );
}
