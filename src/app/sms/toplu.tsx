import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Bilgi, Bos, Buton, Ekran, HataDurumu, Kart, Rozet, Yukleniyor } from '../../components/ui';
import { sinifVelileri, smsKaydet, type Alici } from '../../db/sorgular';
import { bildir } from '../../lib/dialog';
import { useKullanici } from '../../lib/oturum';
import { smsAc, smsOzet, sonucMetni } from '../../lib/sms';
import { useYukle } from '../../lib/useYukle';
import { renk, yazi } from '../../theme';
import { geriDon } from '../../lib/gezinti';

const PARTI = 15;

/**
 * Aynı metni çok veliye gönderir (duyuru veya ödev). Operatörlerin grup mesajına (MMS)
 * çevirmemesi için alıcılar 15'li partiler halinde açılır.
 * Parametreler: duyuruId  veya  tur=odev & sinifIdleri=1,2 & metin=...
 */
export default function TopluSms() {
  const p = useLocalSearchParams<{ duyuruId?: string; tur?: 'odev'; sinifIdleri?: string; metin?: string }>();
  const db = useSQLiteContext();
  const k = useKullanici();
  const [sonuclar, setSonuclar] = useState<Record<number, string>>({});
  const [aciliyor, setAciliyor] = useState(false);

  const { veri, hata, yenile } = useYukle(async (d) => {
    let metin = p.metin ?? '';
    let hedef: number[] | 'hepsi' = (p.sinifIdleri ?? '').split(',').filter(Boolean).map(Number);
    let baslik = 'Ödev SMS';
    if (p.duyuruId) {
      const du = await d.getFirstAsync<{ baslik: string; icerik: string; tum_kurum: number }>(
        'SELECT baslik, icerik, tum_kurum FROM duyurular WHERE id = ?',
        Number(p.duyuruId),
      );
      if (!du) throw new Error('Duyuru bulunamadı.');
      metin = du.icerik;
      baslik = du.baslik;
      hedef = du.tum_kurum
        ? 'hepsi'
        : (await d.getAllAsync<{ sinif_id: number }>('SELECT sinif_id FROM duyuru_siniflari WHERE duyuru_id = ?', Number(p.duyuruId))).map(
            (r) => r.sinif_id,
          );
    }
    const alicilar = await sinifVelileri(d, hedef);
    const partiler: Alici[][] = [];
    for (let i = 0; i < alicilar.length; i += PARTI) partiler.push(alicilar.slice(i, i + PARTI));
    return { metin, baslik, partiler };
  }, `${p.duyuruId}-${p.sinifIdleri}`);

  if (hata) return <HataDurumu mesaj={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;

  const { partiler, metin } = veri;
  const siradaki = partiler.findIndex((_, i) => !sonuclar[i] || sonuclar[i] === 'iptal');
  const toplam = partiler.reduce((t, x) => t + x.length, 0);

  async function gonder(i: number) {
    setAciliyor(true);
    try {
      const parti = partiler[i];
      const sonuc = await smsAc(parti.map((a) => a.telefon), metin);
      if (sonuc === 'yok') return bildir('SMS gönderilemiyor', 'Bu cihaz SMS gönderemiyor.');
      for (const a of parti) {
        await smsKaydet(db, {
          gonderenId: k.id,
          veliId: a.veli_id,
          duyuruId: p.duyuruId ? Number(p.duyuruId) : null,
          telefon: a.telefon,
          metin,
          tur: p.duyuruId ? 'duyuru' : 'odev',
          sonuc,
        });
      }
      setSonuclar((s) => ({ ...s, [i]: sonuc }));
    } finally {
      setAciliyor(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: veri.baslik }} />
      <Ekran
        altBar={
          partiler.length ? (
            siradaki >= 0 ? (
              <Buton
                baslik={`SMS uygulamasını aç (Parti ${siradaki + 1}/${partiler.length})`}
                onPress={() => gonder(siradaki)}
                yukleniyor={aciliyor}
              />
            ) : (
              <Buton baslik="Bitti" onPress={() => geriDon()} />
            )
          ) : undefined
        }
      >
        <Kart stil={{ gap: 6 }}>
          <Text style={[yazi.label, { color: renk.muted }]}>Mesaj</Text>
          <Text style={[yazi.body, { color: renk.text }]}>{metin}</Text>
          <Text style={[yazi.caption, { color: renk.muted }]}>{smsOzet(metin)}</Text>
        </Kart>
        {partiler.length === 0 ? (
          <Bos metin="SMS alacak kayıtlı veli bulunamadı." ikon="people-outline" />
        ) : (
          <>
            <Bilgi metin={`${toplam} veli, ${partiler.length} parti. Mesajlar bu telefonun hattından gider; her partide SMS uygulamasında Gönder'e basın.`} />
            {siradaki < 0 ? <Bilgi ton="basari" metin={`${toplam} veli için SMS ekranı açıldı.`} /> : null}
            {partiler.map((parti, i) => (
              <Kart key={i} stil={[{ gap: 6 }, siradaki === i && { borderWidth: 2, borderColor: renk.primary }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[yazi.body, { color: renk.text, fontWeight: '600' }]}>
                    Parti {i + 1} · {parti.length} alıcı
                  </Text>
                  <Rozet
                    metin={sonuclar[i] ? sonucMetni[sonuclar[i]] : 'Bekliyor'}
                    ton={!sonuclar[i] ? 'notr' : sonuclar[i] === 'iptal' ? 'uyari' : 'basari'}
                  />
                </View>
                <Text style={[yazi.caption, { color: renk.muted, fontSize: 13 }]} numberOfLines={3}>
                  {parti.map((a) => a.ad).join(', ')}
                </Text>
                {sonuclar[i] && sonuclar[i] !== 'iptal' ? (
                  <Buton baslik="Tekrar aç" tur="text" onPress={() => gonder(i)} stil={{ alignSelf: 'flex-start' }} />
                ) : null}
              </Kart>
            ))}
          </>
        )}
      </Ekran>
    </>
  );
}
