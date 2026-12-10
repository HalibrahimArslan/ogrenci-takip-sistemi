import { UserForm } from '@/components/UserForm';
import { Notice, PageHeader } from '@/components/ui';
import { yoneticiGerekli } from '@/lib/oturum';

export const metadata = { title: 'Yeni öğretmen' };

export default async function NewTeacherPage() {
  await yoneticiGerekli();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Yeni öğretmen" backHref="/kurum/ogretmenler" />
      <div className="mb-3">
        <Notice>Öğretmen bu kullanıcı adı ve şifreyle kendi telefonundan veya bilgisayarından giriş yapar.</Notice>
      </div>
      <UserForm isSelf={false} />
    </div>
  );
}
