import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Alan, Bos, Buton, Ekran, Etiket, Haplar, Kart, Yukleniyor } from '../../components/ui';
import { YAKINLIKLAR, type Veli } from '../../db/tipler';
import { bildir, sor } from '../../lib/dialog';
import { adHatasi, sadeceRakam, telefonBicim, telefonHatasi } from '../../lib/dogrulama';
import { useOturum } from '../../lib/oturum';
import { renk, yazi } from '../../theme';
import { geriDon } from '../../lib/gezinti';

/** Y5 · Veli formu. Aynı telefon kayıtlıysa mevcut veli bu öğrenciye bağlanır (kardeşler). */
export default function VeliForm() {
  const p = useLocalSearchParams<{ ogrenciId: string; veliId?: string }>();
  const ogrenciId = Number(p.ogrenciId);
  const veliId = p.veliId ? Number(p.veliId) : null;
  const db = useSQLiteContext();
  const { yonetici } = useOturum();
  const [hazir, setHazir] = useState(!veliId);
  const [f, setF] = useState({ ad: '', soyad: '', telefon: '', yakinlik: 'Anne', sms: true });
  const [hata, setHata] = useState<Record<string, string | null>>({});
  const [kaydediliyor, setKaydediliyor] = useState(false);

  useEffect(() => {
    if (!veliId) return;
    db.getFirstAsync<Veli>(
      'SELECT v.*, ov.yakinlik FROM veliler v JOIN ogrenci_veli ov ON ov.veli_id = v.id WHERE v.id = ? AND ov.ogrenci_id = ?',
      veliId,
      ogrenciId,
    ).then((v) => {
      if (v) setF({ ad: v.ad, soyad: v.soyad, telefon: telefonBicim(v.telefon), yakinlik: v.yakinlik ?? 'Diğer', sms: !!v.sms_alsin });
      setHazir(true);
    });
  }, [db, veliId, ogrenciId]);

  if (!yonetici) return <Bos metin="Bu sayfayı görme yetkiniz yok." ikon="lock-closed-outline" />;
  if (!hazir) return <Yukleniyor />;

  async function kaydet() {
    const h = { ad: adHatasi(f.ad), soyad: adHatasi(f.soyad, 'Soyad'), telefon: telefonHatasi(f.telefon) };
    setHata(h);
    if (Object.values(h).some(Boolean)) return;
    const tel = sadeceRakam(f.telefon);
    setKaydediliyor(true);
    try {
      const mevcut = await db.getFirstAsync<Veli>('SELECT * FROM veliler WHERE telefon = ?', tel);
      if (mevcut && mevcut.id !== veliId) {
        const bagla = await sor(
          'Numara kayıtlı',
          `Bu numara ${mevcut.ad} ${mevcut.soyad} adına kayıtlı. Bu veliyi öğrenciye bağlamak ister misiniz?`,
          'Bağla',
        );
        if (!bagla) return;
        await db.withTransactionAsync(async () => {
          if (veliId) await db.runAsync('DELETE FROM ogrenci_veli WHERE ogrenci_id = ? AND veli_id = ?', ogrenciId, veliId);
          await db.runAsync('INSERT OR REPLACE INTO ogrenci_veli (ogrenci_id, veli_id, yakinlik) VALUES (?, ?, ?)', ogrenciId, mevcut.id, f.yakinlik);
        });
        return geriDon();
      }
      await db.withTransactionAsync(async () => {
        if (veliId) {
          await db.runAsync('UPDATE veliler SET ad = ?, soyad = ?, telefon = ?, sms_alsin = ? WHERE id = ?', f.ad.trim(), f.soyad.trim(), tel, f.sms ? 1 : 0, veliId);
          await db.runAsync('UPDATE ogrenci_veli SET yakinlik = ? WHERE ogrenci_id = ? AND veli_id = ?', f.yakinlik, ogrenciId, veliId);
        } else {
          const r = await db.runAsync('INSERT INTO veliler (ad, soyad, telefon, sms_alsin) VALUES (?, ?, ?, ?)', f.ad.trim(), f.soyad.trim(), tel, f.sms ? 1 : 0);
          await db.runAsync('INSERT INTO ogrenci_veli (ogrenci_id, veli_id, yakinlik) VALUES (?, ?, ?)', ogrenciId, r.lastInsertRowId, f.yakinlik);
        }
      });
      geriDon();
    } catch (e) {
      bildir('Kaydedilemedi', e instanceof Error ? e.message : String(e));
    } finally {
      setKaydediliyor(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: veliId ? 'Veliyi düzenle' : 'Veli ekle' }} />
      <Ekran altBar={<Buton baslik="Kaydet" onPress={kaydet} yukleniyor={kaydediliyor} />}>
        <Kart stil={{ gap: 12 }}>
          <Alan etiket="Ad" value={f.ad} onChangeText={(ad) => setF({ ...f, ad })} hata={hata.ad} maxLength={50} />
          <Alan etiket="Soyad" value={f.soyad} onChangeText={(soyad) => setF({ ...f, soyad })} hata={hata.soyad} maxLength={50} />
          <Alan
            etiket="Cep telefonu"
            value={f.telefon}
            onChangeText={(v) => setF({ ...f, telefon: telefonBicim(v) })}
            hata={hata.telefon}
            keyboardType="phone-pad"
            placeholder="05XX XXX XX XX"
            textContentType="telephoneNumber"
          />
          <View>
            <Etiket>Yakınlık</Etiket>
            <Haplar secenekler={YAKINLIKLAR.map((y) => ({ etiket: y, deger: y }))} secili={f.yakinlik} onSec={(yakinlik) => setF({ ...f, yakinlik })} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}>
            <View style={{ flex: 1 }}>
              <Text style={[yazi.body, { color: renk.text }]}>SMS alsın</Text>
              <Text style={[yazi.caption, { color: renk.muted }]}>{"Devamsızlık ve duyuru SMS'leri bu numaraya gider."}</Text>
            </View>
            <Switch value={f.sms} onValueChange={(sms) => setF({ ...f, sms })} trackColor={{ true: renk.primary }} accessibilityLabel="SMS alsın" />
          </View>
        </Kart>
      </Ekran>
    </>
  );
}
