import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';
import { Text, View } from 'react-native';
import { Bolum, Buton, Ekran, Kart, Satir, type IkonAdi } from '../../components/ui';
import { sor } from '../../lib/dialog';
import { useKullanici, useOturum } from '../../lib/oturum';
import { renk, yazi } from '../../theme';

const YONETIM: { baslik: string; alt: string; ikon: IkonAdi; yol: Href }[] = [
  { baslik: 'Sınıflar', alt: 'Sınıf ekle, sınıf öğretmeni ata', ikon: 'grid-outline', yol: '/kurum/siniflar' },
  { baslik: 'Öğretmenler', alt: 'Hesap aç, şifre sıfırla', ikon: 'person-add-outline', yol: '/kurum/ogretmenler' },
  { baslik: 'Dersler', alt: 'Matematik, Türkçe…', ikon: 'book-outline', yol: '/kurum/dersler' },
  { baslik: 'SMS geçmişi', alt: 'Açılan tüm SMS kayıtları', ikon: 'chatbubbles-outline', yol: '/kurum/sms-gecmisi' },
  { baslik: 'Kurum ayarları', alt: 'Kurum adı', ikon: 'settings-outline', yol: '/kurum/ayarlar' },
];

/** Yöneticide "Kurum" (yönetim + profil), öğretmende "Profil". */
export default function Diger() {
  const k = useKullanici();
  const { yonetici, cikisYap } = useOturum();

  async function cik() {
    if (await sor('Çıkış yap', 'Oturumu kapatmak istiyor musunuz?', 'Çıkış yap')) {
      await cikisYap();
      router.replace('/giris');
    }
  }

  return (
    <Ekran>
      <Kart stil={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: renk.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="person" size={24} color={renk.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[yazi.heading, { color: renk.text }]}>
            {k.ad} {k.soyad}
          </Text>
          <Text style={[yazi.label, { color: renk.muted, fontWeight: '400' }]}>
            {yonetici ? 'Kurum yöneticisi' : 'Öğretmen'} · {k.kullanici_adi}
          </Text>
        </View>
      </Kart>

      {yonetici ? (
        <>
          <Bolum baslik="Kurum yönetimi" />
          <Kart ic={false}>
            {YONETIM.map((m, i) => (
              <Satir
                key={m.baslik}
                baslik={m.baslik}
                alt={m.alt}
                son={i === YONETIM.length - 1}
                sol={<Ionicons name={m.ikon} size={22} color={renk.primary} />}
                onPress={() => router.push(m.yol)}
              />
            ))}
          </Kart>
        </>
      ) : null}

      <Bolum baslik="Hesap" />
      <Kart ic={false}>
        <Satir baslik="Şifre değiştir" sol={<Ionicons name="key-outline" size={22} color={renk.primary} />} onPress={() => router.push('/sifre')} son />
      </Kart>
      <Buton baslik="Çıkış yap" tur="danger" onPress={cik} />
      <Text style={[yazi.caption, { color: renk.muted, textAlign: 'center' }]}>
        Sürüm {Constants.expoConfig?.version ?? '1.0.0'} · Veriler bu telefonda saklanır
      </Text>
    </Ekran>
  );
}
