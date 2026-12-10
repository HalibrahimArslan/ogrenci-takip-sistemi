import { AppNavigation, type NavItem } from '@/components/AppNavigation';
import { kullaniciGerekli, kurumAdi } from '@/lib/oturum';

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const k = await kullaniciGerekli();
  const yonetici = k.rol === 'yonetici';
  const ogeler: NavItem[] = [
    { href: '/', label: yonetici ? 'Panel' : 'Bugün', icon: 'home' },
    { href: '/ogrenciler', label: 'Öğrenciler', icon: 'users' },
    { href: '/dersler', label: 'Dersler', icon: 'book' },
    { href: '/duyurular', label: 'Duyurular', icon: 'megaphone' },
    yonetici ? { href: '/kurum', label: 'Kurum', icon: 'building' } : { href: '/profil', label: 'Profil', icon: 'user' },
  ];
  return (
    <div className="min-h-dvh md:pl-20 lg:pl-64">
      <a href="#icerik" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-field focus:bg-white focus:px-4 focus:py-2 focus:shadow">
        İçeriğe geç
      </a>
      <AppNavigation items={ogeler} institutionName={kurumAdi() ?? ''} userName={`${k.ad} ${k.soyad}`} />
      <main id="icerik" className="mx-auto w-full max-w-6xl px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-12 xl:px-10">
        {children}
      </main>
    </div>
  );
}
