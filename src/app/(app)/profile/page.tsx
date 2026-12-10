import { PasswordForm } from '@/components/PasswordForm';
import { Section, Icon, Card, PageHeader } from '@/components/ui';
import { logOut } from '@/lib/actions/session';
import { requireUser } from '@/lib/session';

export const metadata = { title: 'Profil' };

export default async function ProfilePage() {
  const k = await requireUser();
  return (
    <div>
      <PageHeader title="Profil" backHref={k.role === 'admin' ? '/admin' : undefined} />
      <Card className="flex items-center gap-3 p-4">
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Icon name="user" className="size-6" />
        </span>
        <div>
          <div className="text-lg font-semibold">
            {k.firstName} {k.lastName}
          </div>
          <div className="text-sm text-muted">
            {k.role === 'admin' ? 'Kurum yöneticisi' : 'Öğretmen'} · {k.username}
          </div>
        </div>
      </Card>
      <Section title="Şifre değiştir" />
      <Card className="p-4">
        <PasswordForm />
      </Card>
      <form action={logOut} className="mt-6">
        <button className="btn-danger w-full sm:w-auto">
          <Icon name="logOut" /> Çıkış yap
        </button>
      </form>
    </div>
  );
}
