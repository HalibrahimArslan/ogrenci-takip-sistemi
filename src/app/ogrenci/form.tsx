import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alan, Bos, Buton, Ekran, Etiket, Haplar, Kart, Yukleniyor } from '../../components/ui';
import { ogrenciGetir, siniflariGetir } from '../../db/sorgular';
import { ANNE_BABA_DURUMLARI, type Sinif } from '../../db/tipler';
import { bildir, sor } from '../../lib/dialog';
import { adHatasi, sadeceRakam, tcHatasi } from '../../lib/dogrulama';
import { useOturum } from '../../lib/oturum';
import { View } from 'react-native';
import { geriDon } from '../../lib/gezinti';

interface Form {
  okul_no: string;
  ad: string;
  soyad: string;
  tc: string;
  okul: string;
  sinif_id: number | null;
  adres: string;
  anne_baba_durumu: string | null;
}

type Hatalar = Partial<Record<keyof Form, string | null>>;

function dogrula(f: Form): Hatalar {
  return {
    okul_no: /^\d{1,6}$/.test(f.okul_no.trim()) ? null : 'Okul numarasını girin.',
    ad: adHatasi(f.ad),
    soyad: adHatasi(f.soyad, 'Soyad'),
    tc: tcHatasi(f.tc),
    sinif_id: f.sinif_id ? null : 'Sınıf seçin.',
    adres: f.adres.trim().length < 10 ? 'Adres en az 10 karakter olmalı.' : f.adres.length > 300 ? 'Adres en fazla 300 karakter olabilir.' : null,
    anne_baba_durumu: f.anne_baba_durumu ? null : 'Anne-baba durumunu seçin.',
  };
}

/** Y4 · Öğrenci ekle / düzenle (yalnızca yönetici). */
export default function OgrenciForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const db = useSQLiteContext();
  const { okul, yonetici } = useOturum();
  const [siniflar, setSiniflar] = useState<Sinif[] | null>(null);
  const [f, setF] = useState<Form>({
    okul_no: '', ad: '', soyad: '', tc: '', okul: okul?.okul_adi ?? '', sinif_id: null, adres: '', anne_baba_durumu: null,
  });
  const [hata, setHata] = useState<Hatalar>({});
  const [kaydediliyor, setKaydediliyor] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await siniflariGetir(db);
      if (id) {
        const o = await ogrenciGetir(db, Number(id));
        if (o) setF({ okul_no: o.okul_no, ad: o.ad, soyad: o.soyad, tc: o.tc, okul: o.okul, sinif_id: o.sinif_id, adres: o.adres, anne_baba_durumu: o.anne_baba_durumu });
      } else {
        const ayar = await db.getFirstAsync<{ okul_adi: string }>('SELECT okul_adi FROM okul_ayarlari WHERE id = 1');
        setF((x) => ({ ...x, okul: x.okul || (ayar?.okul_adi ?? ''), sinif_id: s.length === 1 ? s[0].id : x.sinif_id }));
      }
      setSiniflar(s);
    })();
  }, [db, id]);

  if (!yonetici) return <Bos metin="Bu sayfayı görme yetkiniz yok." ikon="lock-closed-outline" />;
  if (!siniflar) return <Yukleniyor />;

  const degis = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  // Alan terk edilince yalnızca o alanı doğrula.
  const blur = (k: keyof Form) => () => setHata((h) => ({ ...h, [k]: dogrula(f)[k] }));

  async function kaydet() {
    const h = dogrula(f);
    if (!h.tc) {
      const ayni = await db.getFirstAsync<{ id: number }>('SELECT id FROM ogrenciler WHERE tc = ? AND id != ?', f.tc, Number(id ?? 0));
      if (ayni) h.tc = 'Bu TC ile kayıtlı bir öğrenci var.';
    }
    setHata(h);
    if (Object.values(h).some(Boolean)) return;
    setKaydediliyor(true);
    try {
      const degerler = [f.sinif_id, f.okul_no.trim(), f.ad.trim(), f.soyad.trim(), f.tc, f.okul.trim(), f.adres.trim(), f.anne_baba_durumu] as const;
      if (id) {
        await db.runAsync(
          'UPDATE ogrenciler SET sinif_id = ?, okul_no = ?, ad = ?, soyad = ?, tc = ?, okul = ?, adres = ?, anne_baba_durumu = ? WHERE id = ?',
          ...degerler,
          Number(id),
        );
        geriDon();
      } else {
        const r = await db.runAsync(
          'INSERT INTO ogrenciler (sinif_id, okul_no, ad, soyad, tc, okul, adres, anne_baba_durumu) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          ...degerler,
        );
        const veli = await sor('Öğrenci kaydedildi', 'Veli eklemek ister misiniz?', 'Veli ekle', 'Sonra');
        if (veli) router.replace(`/veli/form?ogrenciId=${r.lastInsertRowId}`);
        else router.replace(`/ogrenci/${r.lastInsertRowId}`);
      }
    } catch (e) {
      bildir('Kaydedilemedi', e instanceof Error ? e.message : String(e));
    } finally {
      setKaydediliyor(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: id ? 'Öğrenciyi düzenle' : 'Yeni öğrenci' }} />
      <Ekran altBar={<Buton baslik="Kaydet" onPress={kaydet} yukleniyor={kaydediliyor} />}>
        <Kart stil={{ gap: 12 }}>
          <Alan etiket="Okul no" value={f.okul_no} onChangeText={(v) => degis('okul_no', sadeceRakam(v))} onBlur={blur('okul_no')} hata={hata.okul_no} keyboardType="number-pad" maxLength={6} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Alan etiket="Ad" value={f.ad} onChangeText={(v) => degis('ad', v)} onBlur={blur('ad')} hata={hata.ad} maxLength={50} />
            </View>
            <View style={{ flex: 1 }}>
              <Alan etiket="Soyad" value={f.soyad} onChangeText={(v) => degis('soyad', v)} onBlur={blur('soyad')} hata={hata.soyad} maxLength={50} />
            </View>
          </View>
          <Alan
            etiket="TC kimlik no"
            value={f.tc}
            onChangeText={(v) => degis('tc', sadeceRakam(v))}
            onBlur={blur('tc')}
            hata={hata.tc}
            keyboardType="number-pad"
            maxLength={11}
          />
          <Alan etiket="Okul" value={f.okul} onChangeText={(v) => degis('okul', v)} />
        </Kart>
        <Kart stil={{ gap: 12 }}>
          <View>
            <Etiket>Sınıf</Etiket>
            {siniflar.length ? (
              <Haplar
                secenekler={siniflar.map((s) => ({ etiket: s.ad, deger: s.id }))}
                secili={f.sinif_id}
                onSec={(d) => degis('sinif_id', d)}
                hata={hata.sinif_id}
              />
            ) : (
              <Bos metin="Önce Okul sekmesinden sınıf ekleyin." />
            )}
          </View>
          <View>
            <Etiket>Anne-baba durumu</Etiket>
            <Haplar
              secenekler={ANNE_BABA_DURUMLARI.map((d) => ({ etiket: d, deger: d }))}
              secili={f.anne_baba_durumu}
              onSec={(d) => degis('anne_baba_durumu', d)}
              hata={hata.anne_baba_durumu}
            />
          </View>
          <Alan
            etiket="Adres"
            value={f.adres}
            onChangeText={(v) => degis('adres', v)}
            onBlur={blur('adres')}
            hata={hata.adres}
            cokSatir
            maxLength={300}
            yardim="Sonuna ilçe / il yazın (örn. Çankaya / Ankara). Listelerde yalnızca bu kısım görünür."
          />
        </Kart>
      </Ekran>
    </>
  );
}
