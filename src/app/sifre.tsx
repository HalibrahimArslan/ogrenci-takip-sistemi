import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alan, Buton, Ekran, Kart } from '../components/ui';
import { bildir } from '../lib/dialog';
import { sifreDegistir, sifreDogruMu, useKullanici } from '../lib/oturum';
import { geriDon } from '../lib/gezinti';

export default function SifreDegistir() {
  const db = useSQLiteContext();
  const k = useKullanici();
  const [f, setF] = useState({ eski: '', yeni: '', tekrar: '' });
  const [hata, setHata] = useState<Record<string, string | null>>({});
  const [bekle, setBekle] = useState(false);

  async function kaydet() {
    setBekle(true);
    const h = {
      eski: (await sifreDogruMu(db, k.id, f.eski)) ? null : 'Mevcut şifre hatalı.',
      yeni: f.yeni.length < 8 ? 'Şifre en az 8 karakter olmalı.' : null,
      tekrar: f.yeni !== f.tekrar ? 'Şifreler aynı değil.' : null,
    };
    setHata(h);
    if (!Object.values(h).some(Boolean)) {
      await sifreDegistir(db, k.id, f.yeni);
      bildir('Şifreniz değiştirildi');
      geriDon();
    }
    setBekle(false);
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Şifre değiştir' }} />
      <Ekran altBar={<Buton baslik="Kaydet" onPress={kaydet} yukleniyor={bekle} />}>
        <Kart stil={{ gap: 12 }}>
          <Alan etiket="Mevcut şifre" value={f.eski} onChangeText={(eski) => setF({ ...f, eski })} hata={hata.eski} secureTextEntry />
          <Alan etiket="Yeni şifre" value={f.yeni} onChangeText={(yeni) => setF({ ...f, yeni })} hata={hata.yeni} secureTextEntry yardim="En az 8 karakter" />
          <Alan etiket="Yeni şifre (tekrar)" value={f.tekrar} onChangeText={(tekrar) => setF({ ...f, tekrar })} hata={hata.tekrar} secureTextEntry />
        </Kart>
      </Ekran>
    </>
  );
}
