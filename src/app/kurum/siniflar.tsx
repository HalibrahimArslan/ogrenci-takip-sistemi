import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Alan, Bolum, Bos, Buton, Ekran, Etiket, Haplar, HataDurumu, Kart, Satir, Yukleniyor } from '../../components/ui';
import { kullanicilariGetir, siniflariGetir } from '../../db/sorgular';
import { bildir, sor } from '../../lib/dialog';
import { useYukle } from '../../lib/useYukle';
import { renk, yazi } from '../../theme';
import { yoneticiEkrani } from '../../components/YoneticiEkrani';

/** Y6 · Sınıflar: ekle / düzenle / sil, sınıf öğretmeni ata. */
function Siniflar() {
  const db = useSQLiteContext();
  const [duzenlenen, setDuzenlenen] = useState<number | null>(null);
  const [ad, setAd] = useState('');
  const [ogretmen, setOgretmen] = useState<number | null>(null);
  const [hata, setHata] = useState<string | null>(null);

  const { veri, hata: yukHata, yenile } = useYukle(async (d) => ({
    siniflar: await siniflariGetir(d),
    ogretmenler: (await kullanicilariGetir(d)).filter((k) => k.aktif),
  }));

  if (yukHata) return <HataDurumu mesaj={yukHata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;

  function temizle() {
    setDuzenlenen(null);
    setAd('');
    setOgretmen(null);
    setHata(null);
  }

  async function kaydet() {
    const a = ad.trim().toLocaleUpperCase('tr');
    if (!a) return setHata('Sınıf adını girin (örn. 7-A).');
    if (veri!.siniflar.some((s) => s.ad === a && s.id !== duzenlenen)) return setHata('Bu sınıf zaten var.');
    try {
      if (duzenlenen) await db.runAsync('UPDATE siniflar SET ad = ?, sinif_ogretmeni_id = ? WHERE id = ?', a, ogretmen, duzenlenen);
      else await db.runAsync('INSERT INTO siniflar (ad, sinif_ogretmeni_id) VALUES (?, ?)', a, ogretmen);
      temizle();
      yenile();
    } catch (e) {
      bildir('Kaydedilemedi', e instanceof Error ? e.message : String(e));
    }
  }

  async function sil(id: number, sAd: string) {
    const sayi = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM ogrenciler WHERE sinif_id = ?', id);
    if (sayi?.n) return bildir('Silinemez', `Bu sınıfta ${sayi.n} öğrenci var. Önce öğrencileri taşıyın.`);
    const ders = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM ders_kayitlari WHERE sinif_id = ?', id);
    if (ders?.n) return bildir('Silinemez', 'Bu sınıfa ait ders kayıtları var.');
    if (!(await sor('Sınıfı sil', `${sAd} silinsin mi?`, 'Sil'))) return;
    await db.runAsync('DELETE FROM siniflar WHERE id = ?', id);
    temizle();
    yenile();
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Sınıflar' }} />
      <Ekran>
        <Kart stil={{ gap: 12 }}>
          <Text style={[yazi.heading, { color: renk.text }]}>{duzenlenen ? 'Sınıfı düzenle' : 'Yeni sınıf'}</Text>
          <Alan etiket="Sınıf adı" value={ad} onChangeText={setAd} hata={hata} placeholder="7-A" autoCapitalize="characters" maxLength={10} />
          <View>
            <Etiket>Sınıf öğretmeni</Etiket>
            {veri.ogretmenler.length ? (
              <Haplar
                secenekler={[{ etiket: 'Yok', deger: 0 }, ...veri.ogretmenler.map((k) => ({ etiket: `${k.ad} ${k.soyad}`, deger: k.id }))]}
                secili={ogretmen ?? 0}
                onSec={(d) => setOgretmen(d || null)}
              />
            ) : (
              <Text style={[yazi.label, { color: renk.muted, fontWeight: '400' }]}>Önce Öğretmenler ekranından öğretmen ekleyin.</Text>
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Buton baslik={duzenlenen ? 'Güncelle' : 'Ekle'} onPress={kaydet} stil={{ flex: 1 }} />
            {duzenlenen ? <Buton baslik="Vazgeç" tur="secondary" onPress={temizle} stil={{ flex: 1 }} /> : null}
          </View>
          {duzenlenen ? <Buton baslik="Sınıfı sil" tur="text" onPress={() => sil(duzenlenen, ad)} /> : null}
        </Kart>

        <Bolum baslik={`Sınıflar (${veri.siniflar.length})`} />
        {veri.siniflar.length === 0 ? (
          <Bos metin="Henüz sınıf yok." ikon="grid-outline" />
        ) : (
          <Kart ic={false}>
            {veri.siniflar.map((s, i) => (
              <Satir
                key={s.id}
                baslik={s.ad}
                alt={`${s.ogretmen_adi ?? 'Sınıf öğretmeni yok'} · ${s.ogrenci_sayisi} öğrenci`}
                son={i === veri.siniflar.length - 1}
                onPress={() => {
                  setDuzenlenen(s.id);
                  setAd(s.ad);
                  setOgretmen(s.sinif_ogretmeni_id);
                  setHata(null);
                }}
              />
            ))}
          </Kart>
        )}
      </Ekran>
    </>
  );
}

export default yoneticiEkrani(Siniflar);
