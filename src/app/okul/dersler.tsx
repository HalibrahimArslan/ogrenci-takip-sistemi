import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';
import { Alan, Bolum, Bos, Buton, Ekran, HataDurumu, IkonButon, Kart, Satir, Yukleniyor } from '../../components/ui';
import { dersleriGetir } from '../../db/sorgular';
import { bildir, sor } from '../../lib/dialog';
import { useYukle } from '../../lib/useYukle';
import { renk } from '../../theme';
import { yoneticiEkrani } from '../../components/YoneticiEkrani';

const ORNEK = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü', 'Beden Eğitimi', 'Müzik', 'Görsel Sanatlar', 'Bilişim Teknolojileri'];

/** Ders listesi (ders kaydında seçilir). */
function Dersler() {
  const db = useSQLiteContext();
  const [ad, setAd] = useState('');
  const [hata, setHata] = useState<string | null>(null);
  const { veri, hata: yukHata, yenile } = useYukle(dersleriGetir);

  if (yukHata) return <HataDurumu mesaj={yukHata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;

  async function ekle(isim: string) {
    const a = isim.trim();
    if (!a) return setHata('Ders adını girin.');
    if (veri!.some((d) => d.ad.toLocaleLowerCase('tr') === a.toLocaleLowerCase('tr'))) return setHata('Bu ders zaten var.');
    await db.runAsync('INSERT INTO dersler (ad) VALUES (?)', a);
    setAd('');
    setHata(null);
    yenile();
  }

  async function ornekleriEkle() {
    for (const d of ORNEK) await db.runAsync('INSERT OR IGNORE INTO dersler (ad) VALUES (?)', d);
    yenile();
  }

  async function sil(id: number, dAd: string) {
    const n = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM ders_kayitlari WHERE ders_id = ?', id);
    if (n?.n) return bildir('Silinemez', `${dAd} dersine ait ${n.n} kayıt var.`);
    if (!(await sor('Dersi sil', `${dAd} silinsin mi?`, 'Sil'))) return;
    await db.runAsync('DELETE FROM dersler WHERE id = ?', id);
    yenile();
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Dersler' }} />
      <Ekran>
        <Kart stil={{ gap: 12 }}>
          <Alan etiket="Ders adı" value={ad} onChangeText={setAd} hata={hata} placeholder="Matematik" onSubmitEditing={() => ekle(ad)} maxLength={40} />
          <Buton baslik="Ekle" onPress={() => ekle(ad)} />
        </Kart>
        <Bolum baslik={`Dersler (${veri.length})`} />
        {veri.length === 0 ? (
          <Bos metin="Henüz ders yok." ikon="book-outline" eylem={{ baslik: 'Ortaokul derslerini ekle', onPress: ornekleriEkle }} />
        ) : (
          <Kart ic={false}>
            {veri.map((d, i) => (
              <Satir
                key={d.id}
                baslik={d.ad}
                son={i === veri.length - 1}
                sag={
                  <View>
                    <IkonButon ikon="trash-outline" etiket={`${d.ad} sil`} renkKodu={renk.danger} onPress={() => sil(d.id, d.ad)} />
                  </View>
                }
              />
            ))}
          </Kart>
        )}
      </Ekran>
    </>
  );
}

export default yoneticiEkrani(Dersler);
