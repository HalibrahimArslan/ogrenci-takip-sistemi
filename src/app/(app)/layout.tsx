import { AppNavigation, type NavItem } from '@/components/AppNavigation';
import { kullaniciGerekli, kurumAdi } from '@/lib/session';
import { aktifDonem } from '@/lib/queries';

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const k = await kullaniciGerekli();
  const yonetici = k.rol === 'yonetici';
  const ogeler: NavItem[] = [
    { href: '/', label: yonetici ? 'Panel' : 'Bugün', icon: 'home' },
    { href: '/students', label: 'Öğrenciler', icon: 'users' },
    { href: '/lessons', label: 'Dersler', icon: 'book' },
    { href: '/announcements', label: 'Duyurular', icon: 'megaphone' },
    yonetici ? { href: '/admin', label: 'Kurum', icon: 'building' } : { href: '/profile', label: 'Profil', icon: 'user' },
  ];
  return (
    <div className="min-h-dvh">
      <a href="#icerik" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-field focus:bg-white focus:px-4 focus:py-2 focus:shadow">
        İçeriğe geç
      </a>
      <AppNavigation items={ogeler} institutionName={kurumAdi() ?? ''} periodName={aktifDonem().ad} userName={`${k.ad} ${k.soyad}`}>
        <main id="icerik" className="min-w-0 flex-1 px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-0 md:pt-3 md:pb-12">
          {children}
        </main>
      </AppNavigation>
    </div>
  );
}
