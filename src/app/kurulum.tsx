import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Alan, Bilgi, Buton, Ekran, Kart } from '../components/ui';
import { adHatasi } from '../lib/dogrulama';
import { useOturum } from '../lib/oturum';
import { renk, yazi } from '../theme';

/** İlk açılış: kurum (dershane) adı ve yönetici hesabı oluşturulur. Veriler yalnızca bu telefonda tutulur. */
export default function Kurulum() {
  const { kurulumYap } = useOturum();
  const [f, setF] = useState({ kurum: '', ad: '', soyad: '', kadi: '', sifre: '', sifre2: '' });
  const [hata, setHata] = useState<Record<string, string | null>>({});
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const degis = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  async function kaydet() {
    const h = {
      kurum: f.kurum.trim().length < 3 ? 'Kurum adını girin.' : null,
      ad: adHatasi(f.ad),
      soyad: adHatasi(f.soyad, 'Soyad'),
      kadi: /^[a-z0-9.]{3,30}$/.test(f.kadi.trim()) ? null : '3–30 karakter; küçük harf, rakam ve nokta.',
      sifre: f.sifre.length < 8 ? 'Şifre en az 8 karakter olmalı.' : null,
      sifre2: f.sifre !== f.sifre2 ? 'Şifreler aynı değil.' : null,
    };
    setHata(h);
    if (Object.values(h).some(Boolean)) return;
    setKaydediliyor(true);
    try {
      await kurulumYap(f.kurum.trim(), { ad: f.ad.trim(), soyad: f.soyad.trim(), kullanici_adi: f.kadi.trim(), sifre: f.sifre });
      router.replace('/');
    } finally {
      setKaydediliyor(false);
    }
  }

  return (
    <Ekran ustBosluk altBar={<Buton baslik="Kurulumu tamamla" onPress={kaydet} yukleniyor={kaydediliyor} />}>
      <View style={{ gap: 4, marginBottom: 8 }}>
        <Text style={[yazi.title, { color: renk.text }]}>Hoş geldiniz</Text>
        <Text style={[yazi.body, { color: renk.muted }]}>Kurumunuzu ve yönetici hesabını oluşturun.</Text>
      </View>
      <Bilgi metin="Tüm veriler yalnızca bu telefonda saklanır. İnternet veya sunucu gerekmez." />
      <Kart stil={{ gap: 12 }}>
        <Alan etiket="Kurum adı" value={f.kurum} onChangeText={degis('kurum')} hata={hata.kurum} placeholder="Başarı Dershanesi" yardim="Dershanenizin adı. SMS'lerin sonuna eklenir." />
      </Kart>
      <Kart stil={{ gap: 12 }}>
        <Text style={[yazi.heading, { color: renk.text }]}>Yönetici hesabı</Text>
        <Alan etiket="Ad" value={f.ad} onChangeText={degis('ad')} hata={hata.ad} />
        <Alan etiket="Soyad" value={f.soyad} onChangeText={degis('soyad')} hata={hata.soyad} />
        <Alan
          etiket="Kullanıcı adı"
          value={f.kadi}
          onChangeText={(v) => degis('kadi')(v.toLowerCase())}
          hata={hata.kadi}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="ayse.yilmaz"
        />
        <Alan etiket="Şifre" value={f.sifre} onChangeText={degis('sifre')} hata={hata.sifre} secureTextEntry yardim="En az 8 karakter" />
        <Alan etiket="Şifre (tekrar)" value={f.sifre2} onChangeText={degis('sifre2')} hata={hata.sifre2} secureTextEntry />
      </Kart>
    </Ekran>
  );
}
