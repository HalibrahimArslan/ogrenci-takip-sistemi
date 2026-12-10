import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { Yukleniyor } from '../components/ui';
import { VERITABANI, veritabaniHazirla } from '../db/sema';
import { OturumSaglayici, useOturum } from '../lib/oturum';
import { yiginAyarlari } from '../theme';

// Giriş gerektiren ekranlar (kurulum ve giriş dışındaki her şey)
const KORUMALI = [
  'ogrenci/[id]',
  'ogrenci/form',
  'veli/form',
  'yoklama/[sinifId]',
  'sms/devamsiz',
  'sms/toplu',
  'ders/kayit',
  'duyuru/yeni',
  'sifre',
  'kurum/siniflar',
  'kurum/ogretmenler',
  'kurum/kullanici',
  'kurum/dersler',
  'kurum/sms-gecmisi',
  'kurum/ayarlar',
];

function Yigin() {
  const { hazir, kurum, kullanici } = useOturum();
  if (!hazir) return <Yukleniyor />;
  return (
    <Stack screenOptions={yiginAyarlari}>
      <Stack.Protected guard={!kurum}>
        <Stack.Screen name="kurulum" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!!kurum && !kullanici}>
        <Stack.Screen name="giris" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!!kullanici}>
        <Stack.Screen name="(sekmeler)" options={{ headerShown: false }} />
        {KORUMALI.map((ad) => (
          <Stack.Screen key={ad} name={ad} />
        ))}
      </Stack.Protected>
    </Stack>
  );
}

export default function KokDuzen() {
  return (
    <Suspense fallback={<Yukleniyor />}>
      <SQLiteProvider databaseName={VERITABANI} onInit={veritabaniHazirla} useSuspense>
        <OturumSaglayici>
          <StatusBar style="dark" />
          <Yigin />
        </OturumSaglayici>
      </SQLiteProvider>
    </Suspense>
  );
}
