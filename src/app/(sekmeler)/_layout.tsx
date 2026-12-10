import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { Yukleniyor, type IkonAdi } from '../../components/ui';
import { useOturum } from '../../lib/oturum';
import { renk } from '../../theme';

function ikon(ad: IkonAdi) {
  return function SekmeIkonu({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={ad} color={color as string} size={size} />;
  };
}

/** Giriş yapılmışsa role göre sekmeler; değilse kurulum veya giriş ekranına yönlendirir. */
export default function SekmeDuzeni() {
  const { hazir, kurum, kullanici, yonetici } = useOturum();
  if (!hazir) return <Yukleniyor />;
  if (!kurum) return <Redirect href="/kurulum" />;
  if (!kullanici) return <Redirect href="/giris" />;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: renk.primary,
        tabBarInactiveTintColor: renk.muted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        headerTitleStyle: { color: renk.text, fontWeight: '600' },
        sceneStyle: { backgroundColor: renk.background },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen name="index" options={{ title: yonetici ? 'Panel' : 'Bugün', tabBarIcon: ikon('home-outline') }} />
      <Tabs.Screen name="ogrenciler" options={{ title: 'Öğrenciler', tabBarIcon: ikon('people-outline') }} />
      <Tabs.Screen name="dersler" options={{ title: 'Dersler', tabBarIcon: ikon('book-outline') }} />
      <Tabs.Screen name="duyurular" options={{ title: 'Duyurular', tabBarIcon: ikon('megaphone-outline') }} />
      <Tabs.Screen name="diger" options={{ title: yonetici ? 'Kurum' : 'Profil', tabBarIcon: ikon(yonetici ? 'business-outline' : 'person-outline') }} />
    </Tabs>
  );
}
