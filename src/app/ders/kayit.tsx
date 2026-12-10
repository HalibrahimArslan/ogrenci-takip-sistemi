import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Alan, Bilgi, Bos, Buton, Ekran, Etiket, Haplar, IkonButon, Kart, Yukleniyor } from '../../components/ui';
import { dersleriGetir, siniflariGetir } from '../../db/sorgular';
import type { Ders, DersKaydi, Sinif } from '../../db/tipler';
import { bildir, sor } from '../../lib/dialog';
import { useKullanici, useOturum } from '../../lib/oturum';
import { bugun, gunEkle, kisaTarih, uzunTarih } from '../../lib/tarih';
import { renk, yazi } from '../../theme';
import { geriDon } from '../../lib/gezinti';

const SAATLER = [1, 2, 3, 4, 5, 6, 7, 8];

/** Ö4 · Ders kaydı: sınıf, ders, ders saati, işlenen konu, açıklama ve ödev. */
export default function DersKaydiFormu() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const db = useSQLiteContext();
  const k = useKullanici();
  const { kurum, yonetici } = useOturum();
  const [secenek, setSecenek] = useState<{ siniflar: Sinif[]; dersler: Ders[] } | null>(null);
  const [f, setF] = useState({
    tarih: bugun(),
    sinif_id: null as number | null,
    ders_id: null as number | null,
    ders_saati: null as number | null,
    konu: '',
    aciklama: '',
    odev: '',
  });
  const [sahip, setSahip] = useState<number | null>(null);
  const [gecen, setGecen] = useState<string | null>(null);
  const [hata, setHata] = useState<Record<string, string | null>>({});
  const [kaydediliyor, setKaydediliyor] = useState(false);

  useEffect(() => {
    (async () => {
      const [siniflar, dersler] = await Promise.all([siniflariGetir(db), dersleriGetir(db)]);
      if (id) {
        const d = await db.getFirstAsync<DersKaydi>('SELECT * FROM ders_kayitlari WHERE id = ?', Number(id));
        if (d) {
          setSahip(d.ogretmen_id);
          setF({ tarih: d.tarih, sinif_id: d.sinif_id, ders_id: d.ders_id, ders_saati: d.ders_saati, konu: d.konu, aciklama: d.aciklama ?? '', odev: d.odev ?? '' });
        }
      }
      setSecenek({ siniflar, dersler });
    })();
  }, [db, id]);

  // Aynı sınıf + derste bir önceki kaydın konusu
  useEffect(() => {
    if (!f.sinif_id || !f.ders_id) return;
    db.getFirstAsync<{ konu: string }>(
      'SELECT konu FROM ders_kayitlari WHERE sinif_id = ? AND ders_id = ? AND (tarih < ? OR (tarih = ? AND ders_saati < ?)) ORDER BY tarih DESC, ders_saati DESC',
      f.sinif_id, f.ders_id, f.tarih, f.tarih, f.ders_saati ?? 0,
    ).then((r) => setGecen(r?.konu ?? null));
  }, [db, f.sinif_id, f.ders_id, f.tarih, f.ders_saati]);

  if (!secenek) return <Yukleniyor />;
  const duzenleyebilir = !id || yonetici || sahip === k.id;

  async function kaydet() {
    const h = {
      sinif_id: f.sinif_id ? null : 'Sınıf seçin.',
      ders_id: f.ders_id ? null : 'Ders seçin.',
      ders_saati: f.ders_saati ? null : 'Ders saatini seçin.',
      konu: f.konu.trim() ? (f.konu.length > 120 ? 'En fazla 120 karakter.' : null) : 'İşlenen konuyu girin.',
    };
    setHata(h);
    if (Object.values(h).some(Boolean)) return;
    setKaydediliyor(true);
    try {
      const cakisan = await db.getFirstAsync<{ id: number }>(
        'SELECT id FROM ders_kayitlari WHERE sinif_id = ? AND tarih = ? AND ders_saati = ? AND id != ?',
        f.sinif_id, f.tarih, f.ders_saati, Number(id ?? 0),
      );
      if (cakisan) return setHata({ ders_saati: 'Bu sınıfın bu ders saati için kayıt zaten var.' });
      const v = [f.sinif_id, f.ders_id, f.tarih, f.ders_saati, f.konu.trim(), f.aciklama.trim() || null, f.odev.trim() || null] as const;
      if (id) {
        await db.runAsync('UPDATE ders_kayitlari SET sinif_id = ?, ders_id = ?, tarih = ?, ders_saati = ?, konu = ?, aciklama = ?, odev = ? WHERE id = ?', ...v, Number(id));
      } else {
        await db.runAsync('INSERT INTO ders_kayitlari (sinif_id, ders_id, tarih, ders_saati, konu, aciklama, odev, ogretmen_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', ...v, k.id);
      }
      if (f.odev.trim()) {
        const gonder = await sor('Kaydedildi', 'Ödevi bu sınıfın velilerine SMS ile göndermek ister misiniz?', 'Gönder', 'Hayır');
        if (gonder) {
          const ders = secenek!.dersler.find((d) => d.id === f.ders_id)?.ad ?? '';
          const metin = `Sayın veli, ${kisaTarih(f.tarih)} ${ders} ödevi: ${f.odev.trim()} ${kurum?.kurum_adi ?? ''}`.trim();
          return router.replace(`/sms/toplu?tur=odev&sinifIdleri=${f.sinif_id}&metin=${encodeURIComponent(metin)}`);
        }
      }
      geriDon();
    } catch (e) {
      bildir('Kaydedilemedi', e instanceof Error ? e.message : String(e));
    } finally {
      setKaydediliyor(false);
    }
  }

  async function sil() {
    if (!id || !(await sor('Ders kaydını sil', 'Bu kayıt silinsin mi?', 'Sil'))) return;
    await db.runAsync('DELETE FROM ders_kayitlari WHERE id = ?', Number(id));
    geriDon();
  }

  return (
    <>
      <Stack.Screen options={{ title: id ? 'Ders kaydı' : 'Yeni ders kaydı' }} />
      <Ekran altBar={duzenleyebilir ? <Buton baslik="Kaydet" onPress={kaydet} yukleniyor={kaydediliyor} /> : undefined}>
        {!duzenleyebilir ? <Bilgi ton="uyari" metin="Bu kaydı yalnızca dersi giren öğretmen veya yönetici düzenleyebilir." /> : null}
        {secenek.dersler.length === 0 ? (
          <Bos
            metin={yonetici ? 'Önce ders listesini oluşturun (Matematik, Türkçe…).' : 'Ders listesi boş. Kurum yöneticinize başvurun.'}
            eylem={yonetici ? { baslik: 'Dersleri düzenle', onPress: () => router.push('/kurum/dersler') } : undefined}
          />
        ) : null}
        <Kart stil={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <IkonButon ikon="chevron-back" etiket="Önceki gün" onPress={() => setF({ ...f, tarih: gunEkle(f.tarih, -1) })} />
            <Text style={[yazi.label, { color: renk.text, fontWeight: '600' }]}>{uzunTarih(f.tarih)}</Text>
            <IkonButon ikon="chevron-forward" etiket="Sonraki gün" onPress={() => f.tarih < bugun() && setF({ ...f, tarih: gunEkle(f.tarih, 1) })} />
          </View>
          <View>
            <Etiket>Sınıf</Etiket>
            <Haplar secenekler={secenek.siniflar.map((s) => ({ etiket: s.ad, deger: s.id }))} secili={f.sinif_id} onSec={(sinif_id) => setF({ ...f, sinif_id })} hata={hata.sinif_id} />
          </View>
          <View>
            <Etiket>Ders</Etiket>
            <Haplar secenekler={secenek.dersler.map((d) => ({ etiket: d.ad, deger: d.id }))} secili={f.ders_id} onSec={(ders_id) => setF({ ...f, ders_id })} hata={hata.ders_id} />
          </View>
          <View>
            <Etiket>Ders saati</Etiket>
            <Haplar secenekler={SAATLER.map((s) => ({ etiket: `${s}.`, deger: s }))} secili={f.ders_saati} onSec={(ders_saati) => setF({ ...f, ders_saati })} hata={hata.ders_saati} />
          </View>
        </Kart>
        <Kart stil={{ gap: 12 }}>
          {gecen && f.sinif_id && f.ders_id ? <Text style={[yazi.label, { color: renk.muted, fontWeight: '400' }]}>Geçen dersin konusu: {gecen}</Text> : null}
          <Alan etiket="İşlenen konu" value={f.konu} onChangeText={(konu) => setF({ ...f, konu })} hata={hata.konu} maxLength={120} />
          <Alan etiket="Açıklama (isteğe bağlı)" value={f.aciklama} onChangeText={(aciklama) => setF({ ...f, aciklama })} cokSatir maxLength={1000} />
          <Alan etiket="Ödev (isteğe bağlı)" value={f.odev} onChangeText={(odev) => setF({ ...f, odev })} cokSatir maxLength={500} />
        </Kart>
        {id && duzenleyebilir ? <Buton baslik="Kaydı sil" tur="danger" onPress={sil} /> : null}
      </Ekran>
    </>
  );
}
