import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async redirects() {
    return [
      { source: '/giris', destination: '/login', permanent: true },
      { source: '/kurulum', destination: '/setup', permanent: true },
      { source: '/ogrenciler', destination: '/students', permanent: true },
      { source: '/ogrenciler/:path*', destination: '/students/:path*', permanent: true },
      { source: '/siniflar', destination: '/admin/classes', permanent: true },
      { source: '/dersler', destination: '/lessons', permanent: true },
      { source: '/duyurular', destination: '/announcements', permanent: true },
      { source: '/yoklama/:classId', destination: '/attendance/:classId', permanent: true },
      { source: '/kurum/siniflar', destination: '/admin/classes', permanent: true },
      { source: '/kurum/ogretmenler', destination: '/admin/teachers', permanent: true },
      { source: '/kurum/dersler', destination: '/admin/subjects', permanent: true },
      { source: '/kurum/donemler', destination: '/admin/periods', permanent: true },
      { source: '/kurum/ogrenci-durumu', destination: '/admin/student-status', permanent: true },
      { source: '/kurum/ayarlar', destination: '/admin/settings', permanent: true },
      { source: '/kurum/bildirimler', destination: '/admin/notifications', permanent: true },
      { source: '/dersler/:path*', destination: '/lessons/:path*', permanent: true },
      { source: '/duyurular/:path*', destination: '/announcements/:path*', permanent: true },
      { source: '/ogrenciler/:studentId/veli', destination: '/students/:studentId/guardian', permanent: true },
      { source: '/ogrenciler/:studentId/duzenle', destination: '/students/:studentId/edit', permanent: true },
      { source: '/ogrenciler/yeni', destination: '/students/new', permanent: true },
      { source: '/kurum/:path*', destination: '/admin/:path*', permanent: true },
      { source: '/admin/student-status', has: [{ type: 'query', key: 'donem', value: '(?<value>.*)' }], destination: '/admin/student-status?period=:value', permanent: true },
      { source: '/admin/student-status', has: [{ type: 'query', key: 'sinif', value: '(?<value>.*)' }], destination: '/admin/student-status?class=:value', permanent: true },
      { source: '/admin/student-status', has: [{ type: 'query', key: 'durum', value: 'aktif' }], destination: '/admin/student-status?status=active', permanent: true },
      { source: '/admin/student-status', has: [{ type: 'query', key: 'durum', value: 'pasif' }], destination: '/admin/student-status?status=inactive', permanent: true },
      { source: '/admin/student-status', has: [{ type: 'query', key: 'durum', value: 'hepsi' }], destination: '/admin/student-status?status=all', permanent: true },
      { source: '/admin/student-status', has: [{ type: 'query', key: 'esik', value: 'oran90' }], destination: '/admin/student-status?threshold=under_90', permanent: true },
      { source: '/notify/absence', has: [{ type: 'query', key: 'sinif', value: '(?<value>.*)' }], destination: '/notify/absence?class=:value', permanent: true },
      { source: '/notify/absence', has: [{ type: 'query', key: 'tarih', value: '(?<value>.*)' }], destination: '/notify/absence?date=:value', permanent: true },
      { source: '/notify/bulk', has: [{ type: 'query', key: 'duyuru', value: '(?<value>.*)' }], destination: '/notify/bulk?announcement=:value', permanent: true },
      { source: '/notify/bulk', has: [{ type: 'query', key: 'ders', value: '(?<value>.*)' }], destination: '/notify/bulk?lesson=:value', permanent: true },
      { source: '/students/:studentId/guardian', has: [{ type: 'query', key: 'yeni', value: '1' }], destination: '/students/:studentId/guardian?new=1', permanent: true },
      { source: '/students/:studentId/guardian', has: [{ type: 'query', key: 'veli', value: '(?<value>.*)' }], destination: '/students/:studentId/guardian?guardian=:value', permanent: true },
      { source: '/', has: [{ type: 'query', key: 'yoklama', value: 'kaydedildi' }], destination: '/?attendance=saved', permanent: true },
      { source: '/admin/periods', has: [{ type: 'query', key: 'gecis', value: 'tamam' }], destination: '/admin/periods?rollover=done', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
        ],
      },
    ];
  },
};

export default nextConfig;
