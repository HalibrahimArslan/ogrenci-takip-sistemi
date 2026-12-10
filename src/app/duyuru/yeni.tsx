import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Alan, Bilgi, Bos, Buton, Ekran, Etiket, Haplar, Kart, Yukleniyor } from '../../components/ui';
import { sinifVelileri, yetkiliSiniflar } from '../../db/sorgular';
import type { Sinif } from '../../db/tipler';
import { bildir, sor } from '../../lib/dialog';
import { useKullanici, useOturum } from '../../lib/oturum';
import { smsOzet, smsUzunluk } from '../../lib/sms';

const TUM = -1;

/** Ö8 · Duyuru oluştur: başlık, mesaj, sınıf seçimi; kaydedince SMS gönderim ekranı açılır. */
export default function YeniDuyuru() {
  const db = useSQLiteContext();
  const k = useKullanici();
  const { kurum, yonetici } = useOturum();
  const [siniflar, setSiniflar] = useState<Sinif[] | null>(null);
  const [baslik, setBaslik] = useState('');
  const [mesaj, setMesaj] = useState('');
  const [secili, setSecili] = useState<number[]>([]);
  const [aliciSayisi, setAliciSayisi] = useState(0);
  const [hata, setHata] = useState<Record<string, string | null>>({});
  const [kaydediliyor, setKaydediliyor] = useState(false);

  useEffect(() => {
    yetkiliSiniflar(db, k).then((s) => {
      setSiniflar(s);
      if (s.length === 1) setSecili([s[0].id]);
    });
  }, [db, k]);

  useEffect(() => {
    const hedef = secili.includes(TUM) ? 'hepsi' : secili;
    const bos = hedef !== 'hepsi' && !hedef.length;
    (bos ? Promise.resolve([]) : sinifVelileri(db, hedef)).then((a) => setAliciSayisi(a.length));
  }, [db, secili]);

  if (!siniflar) return <Yukleniyor />;

  function sec(d: number) {
    if (d === TUM) return setSecili(secili.includes(TUM) ? [] : [TUM]);
    const kalan = secili.filter((x) => x !== TUM);
    setSecili(kalan.includes(d) ? kalan.filter((x) => x !== d) : [...kalan, d]);
  }

  async function kaydet() {
    const h = {
      baslik: baslik.trim() ? (baslik.length > 80 ? 'En fazla 80 karakter.' : null) : 'Başlık girin.',
      mesaj: mesaj.trim() ? null : 'Mesaj girin.',
      hedef: secili.length ? null : 'En az bir sınıf seçin.',
    };
    setHata(h);
    if (Object.values(h).some(Boolean)) return;
    if (!aliciSayisi) return bildir('Alıcı yok', 'Seçilen sınıflarda SMS alacak kayıtlı veli yok.');
    const evet = await sor('SMS gönderimi', `${aliciSayisi} veliye SMS gönderilecek. Mesajlar bu telefonun hattından gider. Devam edilsin mi?`);
    if (!evet) return;
    setKaydediliyor(true);
    try {
      let duyuruId = 0;
      await db.withTransactionAsync(async () => {
        const r = await db.runAsync(
          'INSERT INTO duyurular (yazar_id, baslik, icerik, tum_kurum) VALUES (?, ?, ?, ?)',
          k.id, baslik.trim(), mesaj.trim(), secili.includes(TUM) ? 1 : 0,
        );
        duyuruId = r.lastInsertRowId;
        for (const s of secili.filter((x) => x !== TUM)) {
          await db.runAsync('INSERT INTO duyuru_siniflari (duyuru_id, sinif_id) VALUES (?, ?)', duyuruId, s);
        }
      });
      router.replace(`/sms/toplu?duyuruId=${duyuruId}`);
    } catch (e) {
      bildir('Kaydedilemedi', e instanceof Error ? e.message : String(e));
    } finally {
      setKaydediliyor(false);
    }
  }

  const uzunluk = smsUzunluk(mesaj);
  const secenekler = [
    ...(yonetici ? [{ etiket: 'Tüm kurum', deger: TUM }] : []),
    ...siniflar.map((s) => ({ etiket: s.ad, deger: s.id })),
  ];

  return (
    <>
      <Stack.Screen options={{ title: 'Yeni duyuru' }} />
      <Ekran altBar={<Buton baslik="Kaydet ve SMS gönder" onPress={kaydet} yukleniyor={kaydediliyor} pasif={!siniflar.length} />}>
        {siniflar.length === 0 ? <Bos metin="Size atanmış sınıf yok. Kurum yöneticinize başvurun." /> : null}
        <Kart stil={{ gap: 12 }}>
          <Alan etiket="Başlık" value={baslik} onChangeText={setBaslik} hata={hata.baslik} maxLength={80} yardim="Uygulamada görünür, SMS'e eklenmez." />
          <Alan
            etiket="Mesaj"
            value={mesaj}
            onChangeText={setMesaj}
            hata={hata.mesaj}
            cokSatir
            placeholder={`Sayın veli, ... ${kurum?.kurum_adi ?? ''}`}
            yardim={mesaj ? smsOzet(mesaj) + (uzunluk.adet > 1 ? ` · Mesaj ${uzunluk.adet} SMS olarak gidecek.` : '') : 'Mesajın sonuna kurum adını yazmayı unutmayın.'}
          />
          <View>
            <Etiket>Kime</Etiket>
            <Haplar secenekler={secenekler} secili={secili} onSec={sec} hata={hata.hedef} />
          </View>
        </Kart>
        <Bilgi metin={`Alıcı: ${aliciSayisi} veli. SMS'ler bu telefonun hattından, 15 kişilik partiler halinde açılır.`} />
      </Ekran>
    </>
  );
}
