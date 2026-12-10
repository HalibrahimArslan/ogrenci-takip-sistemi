import { PasswordForm } from '@/components/PasswordForm';
import { Section, Icon, Card, PageHeader } from '@/components/ui';
import { cikisYap } from '@/lib/actions/session';
import { kullaniciGerekli } from '@/lib/session';

export const metadata = { title: 'Profil' };

export default async function ProfilePage() {
  const k = await kullaniciGerekli();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Profil" backHref={k.rol === 'yonetici' ? '/admin' : undefined} />
      <Card className="flex items-center gap-3 p-4">
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Icon name="user" className="size-6" />
        </span>
        <div>
          <div className="text-lg font-semibold">
            {k.ad} {k.soyad}
          </div>
          <div className="text-sm text-muted">
            {k.rol === 'yonetici' ? 'Kurum yöneticisi' : 'Öğretmen'} · {k.kullanici_adi}
          </div>
        </div>
      </Card>
      <Section title="Şifre değiştir" />
      <Card className="p-4">
        <PasswordForm />
      </Card>
      <form action={cikisYap} className="mt-6">
        <button className="btn-danger w-full sm:w-auto">
          <Icon name="logOut" /> Çıkış yap
        </button>
      </form>
    </div>
  );
}
