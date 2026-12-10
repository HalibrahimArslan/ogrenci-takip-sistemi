import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alan, Bilgi, Buton, Ekran, Kart } from '../../components/ui';
import { useOturum } from '../../lib/oturum';
import { yoneticiEkrani } from '../../components/YoneticiEkrani';
import { geriDon } from '../../lib/gezinti';

/** Kurum ayarları: kurum (dershane) adı, SMS'lerin sonuna eklenir. */
function Ayarlar() {
  const db = useSQLiteContext();
  const { kurum, yenile } = useOturum();
  const [ad, setAd] = useState(kurum?.kurum_adi ?? '');
  const [hata, setHata] = useState<string | null>(null);

  async function kaydet() {
    if (ad.trim().length < 3) return setHata('Kurum adını girin.');
    await db.runAsync('UPDATE kurum_ayarlari SET kurum_adi = ? WHERE id = 1', ad.trim());
    await yenile();
    geriDon();
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Kurum ayarları' }} />
      <Ekran altBar={<Buton baslik="Kaydet" onPress={kaydet} />}>
        <Kart stil={{ gap: 12 }}>
          <Alan etiket="Kurum adı" value={ad} onChangeText={setAd} hata={hata} yardim="Devamsızlık SMS'inin sonuna eklenir." placeholder="Başarı Dershanesi" />
        </Kart>
        <Bilgi
          ton="uyari"
          metin="Veriler yalnızca bu telefonda saklanır. Telefon kaybolur veya uygulama silinirse veriler de silinir. TC, adres ve aile durumu kişisel veridir (KVKK); telefonu ekran kilidiyle koruyun."
        />
      </Ekran>
    </>
  );
}

export default yoneticiEkrani(Ayarlar);
