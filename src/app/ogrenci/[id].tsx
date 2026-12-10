import * as Linking from 'expo-linking';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Bolum, Bos, Buton, Ekran, HataDurumu, IkonButon, Kart, Rozet, Satir, Yukleniyor } from '../../components/ui';
import { devamsizlikSayilari, ogrenciGetir, ogrenciVelileri } from '../../db/sorgular';
import { bildir, sor } from '../../lib/dialog';
import { maskeAdres, maskeTc, telefonBicim } from '../../lib/dogrulama';
import { useOturum } from '../../lib/oturum';
import { smsAc } from '../../lib/sms';
import { kisaTarih } from '../../lib/tarih';
import { useYukle } from '../../lib/useYukle';
import { DURUMLAR, durumBilgi, renk, yazi, type Durum } from '../../theme';

/** Y3 / Ö6 · Öğrenci detayı. TC ve adres yalnızca yöneticiye, maskeli gösterilir. */
export default function OgrenciDetay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ogrId = Number(id);
  const db = useSQLiteContext();
  const { yonetici } = useOturum();
  const [tcAcik, setTcAcik] = useState(false);
  const [adresAcik, setAdresAcik] = useState(false);

  // "Göster" ile açılan TC 10 saniye sonra yeniden gizlenir.
  useEffect(() => {
    if (!tcAcik) return;
    const t = setTimeout(() => setTcAcik(false), 10_000);
    return () => clearTimeout(t);
  }, [tcAcik]);

  const { veri, hata, yenile } = useYukle(async (d) => {
    const ogrenci = await ogrenciGetir(d, ogrId);
    const veliler = await ogrenciVelileri(d, ogrId);
    const sayilar = await devamsizlikSayilari(d, ogrId);
    const sonlar = await d.getAllAsync<{ tarih: string; durum: Durum }>(
      `SELECT tarih, durum FROM yoklamalar WHERE ogrenci_id = ? AND durum != 'G' ORDER BY tarih DESC LIMIT 10`,
      ogrId,
    );
    return { ogrenci, veliler, sayilar, sonlar };
  }, id);

  if (hata) return <HataDurumu mesaj={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;
  const { ogrenci: o, veliler, sayilar, sonlar } = veri;
  if (!o) return <Bos metin="Öğrenci bulunamadı." />;

  async function aktiflikDegistir() {
    if (!o) return;
    if (o.aktif) {
      const evet = await sor('Öğrenciyi pasife al', `${o.ad} ${o.soyad} listelerden ve yoklamadan çıkarılacak. Kayıt silinmez.`, 'Pasife al');
      if (!evet) return;
    }
    await db.runAsync('UPDATE ogrenciler SET aktif = ? WHERE id = ?', o.aktif ? 0 : 1, o.id);
    yenile();
  }

  async function veliKaldir(veliId: number, ad: string) {
    if (!(await sor('Veliyi kaldır', `${ad} bu öğrenciden kaldırılsın mı?`, 'Kaldır'))) return;
    await db.runAsync('DELETE FROM ogrenci_veli WHERE ogrenci_id = ? AND veli_id = ?', ogrId, veliId);
    // Başka öğrenciye bağlı değilse veli kaydını da sil.
    await db.runAsync('DELETE FROM veliler WHERE id = ? AND NOT EXISTS (SELECT 1 FROM ogrenci_veli WHERE veli_id = ?)', veliId, veliId);
    yenile();
  }

  async function smsYaz(tel: string) {
    const r = await smsAc([tel], '');
    if (r === 'yok') bildir('SMS gönderilemiyor', 'Bu cihaz SMS gönderemiyor.');
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: `${o.ad} ${o.soyad}`,
          headerRight: yonetici ? () => <Buton baslik="Düzenle" tur="text" onPress={() => router.push(`/ogrenci/form?id=${o.id}`)} /> : undefined,
        }}
      />
      <Ekran>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={[yazi.label, { color: renk.muted, fontWeight: '400' }]}>
            {o.sinif_adi} · Öğrenci no {o.okul_no}
          </Text>
          {!o.aktif ? <Rozet metin="Pasif" ton="hata" /> : null}
        </View>

        <Kart ic={false}>
          {yonetici ? (
            <Satir
              baslik={tcAcik ? o.tc : maskeTc(o.tc)}
              alt="TC kimlik no"
              sag={<Buton baslik={tcAcik ? 'Gizle' : 'Göster'} tur="text" onPress={() => setTcAcik(!tcAcik)} />}
            />
          ) : null}
          <Satir baslik={o.okul || "—"} alt="Gittiği okul" />
          {yonetici ? <Satir baslik={o.anne_baba_durumu} alt="Anne-baba durumu" /> : null}
          {yonetici ? (
            <Satir
              baslik={adresAcik ? o.adres : maskeAdres(o.adres)}
              alt="Adres"
              son
              sag={<Buton baslik={adresAcik ? 'Gizle' : 'Göster'} tur="text" onPress={() => setAdresAcik(!adresAcik)} />}
            />
          ) : null}
        </Kart>

        <Bolum
          baslik="Veliler"
          sag={yonetici ? <Buton baslik="+ Veli ekle" tur="text" onPress={() => router.push(`/veli/form?ogrenciId=${o.id}`)} /> : undefined}
        />
        {veliler.length === 0 ? (
          <Text style={[yazi.label, { color: renk.muted, fontWeight: '400' }]}>Kayıtlı veli yok.</Text>
        ) : (
          <Kart ic={false}>
            {veliler.map((v, i) => (
              <Satir
                key={v.id}
                baslik={`${v.ad} ${v.soyad} · ${v.yakinlik}`}
                alt={`${telefonBicim(v.telefon)} · ${v.sms_alsin ? 'SMS alır' : 'SMS almaz'}`}
                son={i === veliler.length - 1}
                onPress={yonetici ? () => router.push(`/veli/form?ogrenciId=${o.id}&veliId=${v.id}`) : undefined}
                sag={
                  <View style={{ flexDirection: 'row' }}>
                    <IkonButon ikon="call-outline" etiket={`${v.ad} ara`} onPress={() => Linking.openURL(`tel:${v.telefon}`)} />
                    <IkonButon ikon="chatbubble-outline" etiket={`${v.ad} SMS`} onPress={() => smsYaz(v.telefon)} />
                    {yonetici ? (
                      <IkonButon ikon="trash-outline" etiket={`${v.ad} kaldır`} renkKodu={renk.danger} onPress={() => veliKaldir(v.id, `${v.ad} ${v.soyad}`)} />
                    ) : null}
                  </View>
                }
              />
            ))}
          </Kart>
        )}

        <Bolum baslik="Devamsızlık" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {DURUMLAR.map((d) => (
            <Kart key={d} stil={{ flex: 1, alignItems: 'center' }} ic>
              <Text style={{ fontSize: 22, fontWeight: '700', color: durumBilgi[d].renk }}>{sayilar[d]}</Text>
              <Text style={[yazi.caption, { color: renk.muted }]}>{durumBilgi[d].ad}</Text>
            </Kart>
          ))}
        </View>
        {sayilar.Y >= 10 ? <Rozet metin={`${sayilar.Y} gün devamsız`} ton="hata" /> : null}
        {sonlar.length ? (
          <Kart ic={false}>
            {sonlar.map((s, i) => (
              <Satir
                key={s.tarih}
                baslik={kisaTarih(s.tarih)}
                son={i === sonlar.length - 1}
                sag={<Rozet metin={durumBilgi[s.durum].ad} ton={s.durum === 'Y' ? 'hata' : s.durum === 'GK' ? 'uyari' : 'bilgi'} />}
              />
            ))}
          </Kart>
        ) : null}

        {yonetici ? (
          <Buton
            baslik={o.aktif ? 'Öğrenciyi pasife al' : 'Öğrenciyi yeniden aktif et'}
            tur={o.aktif ? 'danger' : 'secondary'}
            onPress={aktiflikDegistir}
            stil={{ marginTop: 16 }}
          />
        ) : null}
      </Ekran>
    </>
  );
}
