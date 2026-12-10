import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Bilgi, Bos, Buton, Ekran, HataDurumu, IkonButon, Yukleniyor } from '../../components/ui';
import { sinifOgrencileri, yoklamaGetir, yoklamaKaydet } from '../../db/sorgular';
import { bildir, sor } from '../../lib/dialog';
import { useKullanici, useOturum } from '../../lib/oturum';
import { bugun, gunEkle, tarihSaat, uzunTarih } from '../../lib/tarih';
import { useYukle } from '../../lib/useYukle';
import { DURUMLAR, durumBilgi, renk, yazi, type Durum } from '../../theme';
import { geriDon } from '../../lib/gezinti';

/** Ö2 · Yoklama al: liste + her satırda G / Y / GK / İ, altta tek kaydet butonu. */
export default function YoklamaAl() {
  const p = useLocalSearchParams<{ sinifId: string; tarih?: string }>();
  const sinifId = Number(p.sinifId);
  const db = useSQLiteContext();
  const k = useKullanici();
  const { yonetici } = useOturum();
  const [tarih, setTarih] = useState(p.tarih ?? bugun());
  // Kullanıcının bu ekranda yaptığı değişiklikler; kayıtlı değerlerin üzerine yazılır.
  const [degisen, setDegisen] = useState<Record<number, Durum>>({});
  const [kaydediliyor, setKaydediliyor] = useState(false);

  const { veri, hata, yenile } = useYukle(async (d) => {
    const sinif = await d.getFirstAsync<{ ad: string; sinif_ogretmeni_id: number | null }>('SELECT ad, sinif_ogretmeni_id FROM siniflar WHERE id = ?', sinifId);
    const ogrenciler = await sinifOgrencileri(d, sinifId);
    const kayitlar = await yoklamaGetir(d, sinifId, tarih);
    return { sinif, ogrenciler, kayitlar };
  }, `${sinifId}-${tarih}`);

  // Kayıtlı yoklama varsa onu, yoksa herkesi "Geldi" olarak başlat.
  const durumlar = useMemo<Record<number, Durum>>(() => {
    if (!veri) return {};
    const kayitli = new Map(veri.kayitlar.map((r) => [r.ogrenci_id, r.durum]));
    return Object.fromEntries(veri.ogrenciler.map((o) => [o.id, degisen[o.id] ?? kayitli.get(o.id) ?? 'G']));
  }, [veri, degisen]);

  function tarihDegis(t: string) {
    setTarih(t);
    setDegisen({});
  }

  const sayilar = useMemo(() => {
    const c: Record<Durum, number> = { G: 0, Y: 0, GK: 0, I: 0 };
    Object.values(durumlar).forEach((d) => c[d]++);
    return c;
  }, [durumlar]);

  if (hata) return <HataDurumu mesaj={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;
  if (!veri.sinif) return <Bos metin="Sınıf bulunamadı." />;

  const yetkili = yonetici || veri.sinif.sinif_ogretmeni_id === k.id;
  const enEski = gunEkle(bugun(), -30);
  const sonKayit = veri.kayitlar.map((r) => r.kayit_zamani).sort().pop();

  async function kaydet() {
    setKaydediliyor(true);
    try {
      await yoklamaKaydet(db, tarih, durumlar, k.id);
    } catch (e) {
      setKaydediliyor(false);
      return bildir('Kaydedilemedi', e instanceof Error ? e.message : String(e));
    }
    setKaydediliyor(false);
    if (sayilar.Y > 0) {
      const evet = await sor('Yoklama kaydedildi', `${sayilar.Y} öğrenci gelmedi. Velilere SMS göndermek ister misiniz?`, 'Gönder', 'Sonra');
      if (evet) return router.replace(`/sms/devamsiz?sinifId=${sinifId}&tarih=${tarih}`);
    } else {
      bildir('Yoklama kaydedildi');
    }
    geriDon();
  }

  return (
    <>
      <Stack.Screen options={{ title: `${veri.sinif.ad} · Yoklama` }} />
      <Ekran
        kaydir={false}
        altBar={
          veri.ogrenciler.length > 0 && yetkili ? (
            <Buton baslik={veri.kayitlar.length ? 'Yoklamayı güncelle' : 'Yoklamayı kaydet'} onPress={kaydet} yukleniyor={kaydediliyor} />
          ) : undefined
        }
      >
        {/* Tarih: öğretmen yalnızca bugün, yönetici son 30 gün */}
        <View style={{ backgroundColor: renk.surface, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 }}>
            {yonetici ? (
              <IkonButon ikon="chevron-back" etiket="Önceki gün" onPress={() => tarih > enEski && tarihDegis(gunEkle(tarih, -1))} />
            ) : (
              <View style={{ width: 44 }} />
            )}
            <Text style={[yazi.label, { color: renk.text, fontWeight: '600' }]}>{uzunTarih(tarih)}</Text>
            {yonetici ? (
              <IkonButon ikon="chevron-forward" etiket="Sonraki gün" onPress={() => tarih < bugun() && tarihDegis(gunEkle(tarih, 1))} />
            ) : (
              <View style={{ width: 44 }} />
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 8 }}>
            <Text style={[yazi.label, { color: '#374151', fontWeight: '600' }]}>{veri.ogrenciler.length} öğrenci</Text>
            {DURUMLAR.map((d) => (
              <Text key={d} style={[yazi.label, { color: durumBilgi[d].renk, fontWeight: '600' }]}>
                {sayilar[d]} {durumBilgi[d].kisa}
              </Text>
            ))}
            <View style={{ flex: 1 }} />
            {yetkili ? (
              <Buton
                baslik="Tümü geldi"
                tur="text"
                onPress={() => setDegisen(Object.fromEntries(veri.ogrenciler.map((o) => [o.id, 'G' as Durum])))}
              />
            ) : null}
          </View>
        </View>

        <View style={{ flex: 1 }}>
          {!yetkili ? (
            <View style={{ padding: 16 }}>
              <Bilgi ton="uyari" metin="Bu sınıfın yoklamasını yalnızca sınıf öğretmeni veya yönetici alabilir." />
            </View>
          ) : null}
          {sonKayit ? (
            <View style={{ padding: 16, paddingBottom: 0 }}>
              <Bilgi metin={`Bu yoklama ${tarihSaat(sonKayit).split(' ')[1]}'de kaydedildi. Değişiklikler güncellenir.`} />
            </View>
          ) : null}
          {veri.ogrenciler.length === 0 ? (
            <Bos metin="Bu sınıfta kayıtlı öğrenci yok." ikon="people-outline" />
          ) : (
            <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
              {veri.ogrenciler.map((o) => {
                const secili = durumlar[o.id] ?? 'G';
                return (
                  <View
                    key={o.id}
                    style={{
                      minHeight: 60,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      paddingLeft: 16,
                      paddingRight: 12,
                      borderBottomWidth: 1,
                      borderBottomColor: renk.divider,
                      backgroundColor: secili === 'Y' ? renk.dangerSoft : renk.surface,
                    }}
                  >
                    <Text style={[yazi.caption, { color: renk.muted, width: 28, fontSize: 13 }]}>{o.okul_no}</Text>
                    <Text style={[yazi.body, { color: renk.text, flex: 1, fontWeight: '500' }]} numberOfLines={2}>
                      {o.ad} {o.soyad}
                    </Text>
                    <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: renk.border, borderRadius: 8, overflow: 'hidden' }}>
                      {DURUMLAR.map((d, i) => {
                        const acik = secili === d;
                        return (
                          <Pressable
                            key={d}
                            disabled={!yetkili}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: acik }}
                            accessibilityLabel={`${o.ad} ${o.soyad} ${durumBilgi[d].ad}`}
                            onPress={() => setDegisen((s) => ({ ...s, [o.id]: d }))}
                            style={{
                              width: 44,
                              height: 44,
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderLeftWidth: i ? 1 : 0,
                              borderLeftColor: '#E5E7EB',
                              backgroundColor: acik ? durumBilgi[d].renk : renk.surface,
                            }}
                          >
                            <Text style={{ fontSize: 13, fontWeight: '700', color: acik ? '#FFFFFF' : renk.muted }}>{durumBilgi[d].kisa}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      </Ekran>
    </>
  );
}
