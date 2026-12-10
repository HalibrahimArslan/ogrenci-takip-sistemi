import { redirect } from 'next/navigation';
import { getInstitutionName } from '@/lib/session';
import { SetupForm } from './SetupForm';

export const metadata = { title: 'Kurulum' };

export default function SetupPage() {
  if (getInstitutionName()) redirect('/login');
  return (
    <>
      <h1 className="text-2xl font-bold">Hoş geldiniz</h1>
      <p className="mt-1 mb-5 text-muted">Kurumunuzu ve yönetici hesabını oluşturun.</p>
      <SetupForm />
    </>
  );
}
