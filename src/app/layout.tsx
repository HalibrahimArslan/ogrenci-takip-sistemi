import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { connection } from 'next/server';
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar';
import './globals.css';

const inter = Inter({ variable: '--font-inter', subsets: ['latin', 'latin-ext'] });

export const metadata: Metadata = {
  title: { default: 'Öğrenci Takip', template: '%s · Öğrenci Takip' },
  description: 'Dershaneler için yoklama, veli bildirimi, ders takibi ve duyurular.',
  applicationName: 'Öğrenci Takip',
  appleWebApp: { capable: true, title: 'Öğrenci Takip', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#f9fafb',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  // Tüm sayfalar veritabanını okur: derleme sırasında değil, her istekte çalışsınlar.
  await connection();
  return (
    <html lang="tr" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
