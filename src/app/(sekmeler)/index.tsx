import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Bilgi, Bolum, Bos, Buton, Ekran, HataDurumu, Kart, Rozet, Satir, Yukleniyor } from '../../components/ui';
import { dersKayitlari, gelmeyenler, gunOzeti, yetkiliSiniflar, type SinifYoklamaOzeti } from '../../db/sorgular';
import { useKullanici, useOturum } from '../../lib/oturum';
import { bugun, selamla, uzunTarih } from '../../lib/tarih';
import { useYukle } from '../../lib/useYukle';
import { renk, yazi } from '../../theme';

/** Öğretmen için "Bugün", yönetici için "Panel". */
export default function AnaSayfa() {
  const k = useKullanici();
  const { kurum, yonetici } = useOturum();
  const tarih = bugun();

  const { veri, hata, yenile } = useYukle(async (db) => {
    const siniflar = await yetkiliSiniflar(db, k);
    const ozet = await gunOzeti(db, tarih, siniflar);
    const yoklar = await gelmeyenler(db, tarih, yonetici ? undefined : siniflar.map((s) => s.id));
    const dersler = (await dersKayitlari(db, yonetici ? undefined : k.id)).filter((d) => d.tarih === tarih);
    return { ozet, yoklar, dersler };
  }, `${k.id}-${tarih}`);

  if (hata) return <HataDurumu mesaj={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;

  const { ozet, yoklar, dersler } = veri;
  const alinmayan = ozet.filter((o) => !o.alindi && (o.sinif.ogrenci_sayisi ?? 0) > 0);
  const smsBekleyen = ozet.reduce((t, o) => t + o.smsBekleyen, 0);

  return (
    <Ekran>
      <View>
        <Text style={[yazi.label, { color: renk.muted, fontWeight: '400' }]}>{uzunTarih(tarih)}</Text>
        <Text style={[yazi.title, { color: renk.text }]}>{yonetici ? kurum?.kurum_adi : `${selamla()}, ${k.ad}`}</Text>
      </View>

      {yonetici ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Sayac sayi={yoklar.length} etiket="Bugün devamsız" renkKodu={renk.danger} />
          <Sayac sayi={alinmayan.length} etiket="Yoklaması alınmadı" renkKodu={renk.warning} />
          <Sayac sayi={smsBekleyen} etiket="SMS bekleyen öğrenci" renkKodu={renk.primary} />
        </View>
      ) : null}

      <Bolum baslik={yonetici ? 'Sınıfların yoklaması' : 'Yoklama'} />
      {ozet.length === 0 ? (
        <Kart>
          <Bos
            metin={yonetici ? 'Henüz sınıf eklenmedi.' : 'Size atanmış sınıf yok. Kurum yöneticinize başvurun.'}
            eylem={yonetici ? { baslik: 'Sınıf ekle', onPress: () => router.push('/kurum/siniflar') } : undefined}
          />
        </Kart>
      ) : yonetici ? (
        <>
          {alinmayan.length === 0 ? <Bilgi ton="basari" metin="Tüm sınıfların yoklaması alındı." /> : null}
          <Kart ic={false}>
            {ozet.map((o, i) => (
              <SinifSatiri key={o.sinif.id} o={o} tarih={tarih} son={i === ozet.length - 1} />
            ))}
          </Kart>
        </>
      ) : (
        ozet.map((o) => <YoklamaKarti key={o.sinif.id} o={o} tarih={tarih} />)
      )}

      <Bolum baslik="Bugün gelmeyenler" />
      {yoklar.length === 0 ? (
        <Text style={[yazi.label, { color: renk.muted, fontWeight: '400' }]}>Bugün devamsız öğrenci yok.</Text>
      ) : (
        <Kart ic={false}>
          {yoklar.map((g, i) => (
            <Satir
              key={g.id}
              baslik={`${g.ad} ${g.soyad}`}
              alt={g.sinif_adi}
              son={i === yoklar.length - 1}
              onPress={() => router.push(`/ogrenci/${g.id}`)}
              sag={<Rozet metin={g.sms_sayisi > 0 ? 'SMS açıldı' : 'SMS bekliyor'} ton={g.sms_sayisi > 0 ? 'basari' : 'uyari'} />}
            />
          ))}
        </Kart>
      )}

      <Bolum baslik={yonetici ? 'Bugün girilen dersler' : 'Bugünkü ders kayıtlarım'} sag={<Buton baslik="+ Ders kaydı" tur="text" onPress={() => router.push('/ders/kayit')} />} />
      {dersler.length === 0 ? (
        <Text style={[yazi.label, { color: renk.muted, fontWeight: '400' }]}>Bugün girilmiş ders kaydı yok.</Text>
      ) : (
        <Kart ic={false}>
          {dersler.map((d, i) => (
            <Satir
              key={d.id}
              baslik={`${d.ders_adi} · ${d.sinif_adi}`}
              alt={`${d.ders_saati}. ders · ${d.konu}`}
              son={i === dersler.length - 1}
              onPress={() => router.push(`/ders/kayit?id=${d.id}`)}
            />
          ))}
        </Kart>
      )}
    </Ekran>
  );
}

function Sayac({ sayi, etiket, renkKodu }: { sayi: number; etiket: string; renkKodu: string }) {
  return (
    <Kart stil={{ flex: 1 }} ic>
      <Text style={{ fontSize: 28, fontWeight: '700', color: renkKodu }}>{sayi}</Text>
      <Text style={[yazi.caption, { color: renk.muted }]}>{etiket}</Text>
    </Kart>
  );
}

function yoklamaRozeti(o: SinifYoklamaOzeti) {
  if (!o.alindi) return <Rozet metin="Alınmadı" ton="uyari" />;
  return <Rozet metin={o.gelmeyen ? `Alındı · ${o.gelmeyen} devamsız` : 'Alındı'} ton="basari" />;
}

function SinifSatiri({ o, tarih, son }: { o: SinifYoklamaOzeti; tarih: string; son: boolean }) {
  return (
    <Satir
      baslik={o.sinif.ad}
      alt={`${o.sinif.ogretmen_adi ?? 'Sınıf öğretmeni yok'} · ${o.sinif.ogrenci_sayisi ?? 0} öğrenci`}
      son={son}
      onPress={() => router.push(`/yoklama/${o.sinif.id}?tarih=${tarih}`)}
      sag={yoklamaRozeti(o)}
    />
  );
}

function YoklamaKarti({ o, tarih }: { o: SinifYoklamaOzeti; tarih: string }) {
  return (
    <Kart stil={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={[yazi.heading, { color: renk.text }]}>{o.sinif.ad} yoklaması</Text>
        {yoklamaRozeti(o)}
      </View>
      <Text style={[yazi.label, { color: renk.muted, fontWeight: '400' }]}>{o.sinif.ogrenci_sayisi ?? 0} öğrenci · Sınıf öğretmenisiniz</Text>
      <Buton
        baslik={o.alindi ? 'Yoklamayı düzenle' : 'Yoklama al'}
        tur={o.alindi ? 'secondary' : 'primary'}
        onPress={() => router.push(`/yoklama/${o.sinif.id}?tarih=${tarih}`)}
      />
      {o.smsBekleyen > 0 ? (
        <Buton
          baslik={`${o.smsBekleyen} öğrencinin velisine SMS gönder`}
          tur="text"
          ikon="chatbubble-outline"
          onPress={() => router.push(`/sms/devamsiz?sinifId=${o.sinif.id}&tarih=${tarih}`)}
        />
      ) : null}
    </Kart>
  );
}
