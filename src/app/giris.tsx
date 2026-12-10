import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Alan, Buton, Ekran, IkonButon } from '../components/ui';
import { bildir } from '../lib/dialog';
import { useOturum } from '../lib/oturum';
import { kose, renk, yazi } from '../theme';

export default function Giris() {
  const { kurum, kullanici, girisYap } = useOturum();
  const [kadi, setKadi] = useState('');
  const [sifre, setSifre] = useState('');
  const [goster, setGoster] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [bekle, setBekle] = useState(false);

  if (kullanici) return <Redirect href="/" />;

  async function gir() {
    if (!kadi.trim() || !sifre) return setHata('Kullanıcı adı ve şifre boş olamaz.');
    setBekle(true);
    const h = await girisYap(kadi, sifre);
    setBekle(false);
    if (h) setHata(h);
    else router.replace('/');
  }

  return (
    <Ekran ustBosluk>
      <View style={{ alignItems: 'center', gap: 12, marginTop: 40, marginBottom: 24 }}>
        <View style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: renk.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="school-outline" size={36} color="#FFFFFF" />
        </View>
        <Text style={[yazi.title, { color: renk.text }]}>Öğrenci Takip</Text>
        <Text style={[yazi.label, { color: renk.muted, fontWeight: '400' }]}>{kurum?.kurum_adi}</Text>
      </View>
      <Alan
        etiket="Kullanıcı adı"
        value={kadi}
        onChangeText={(v) => {
          setKadi(v);
          setHata(null);
        }}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
      />
      <View>
        <Alan
          etiket="Şifre"
          value={sifre}
          onChangeText={(v) => {
            setSifre(v);
            setHata(null);
          }}
          secureTextEntry={!goster}
          autoComplete="password"
          textContentType="password"
          onSubmitEditing={gir}
          style={{ paddingRight: 48 }}
        />
        <View style={{ position: 'absolute', right: 2, top: 28 }}>
          <IkonButon ikon={goster ? 'eye-off-outline' : 'eye-outline'} etiket={goster ? 'Şifreyi gizle' : 'Şifreyi göster'} onPress={() => setGoster(!goster)} renkKodu={renk.muted} />
        </View>
      </View>
      {hata ? (
        <View style={{ backgroundColor: '#FEE2E2', borderRadius: kose.alan, padding: 12 }}>
          <Text style={[yazi.label, { color: '#991B1B' }]}>{hata}</Text>
        </View>
      ) : null}
      <Buton baslik="Giriş yap" onPress={gir} yukleniyor={bekle} stil={{ marginTop: 8 }} />
      <Buton baslik="Şifremi unuttum" tur="text" onPress={() => bildir('Şifremi unuttum', 'Şifrenizi kurum yöneticiniz sıfırlayabilir.')} />
    </Ekran>
  );
}
