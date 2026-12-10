import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { Alan, Bos, Buton, Ekran, Haplar, HataDurumu, Kart, Satir, Yukleniyor } from '../../components/ui';
import { yetkiliSiniflar } from '../../db/sorgular';
import type { Ogrenci } from '../../db/tipler';
import { maskeTc } from '../../lib/dogrulama';
import { useKullanici, useOturum } from '../../lib/oturum';
import { useYukle } from '../../lib/useYukle';
import { renk, yazi } from '../../theme';

/** Y2 / Ö5 · Öğrenci listesi. Öğretmen yalnızca kendi sınıflarını görür ve TC görmez. */
export default function Ogrenciler() {
  const k = useKullanici();
  const { yonetici } = useOturum();
  const [arama, setArama] = useState('');
  const [sinif, setSinif] = useState<number | 'hepsi'>('hepsi');
  const [pasif, setPasif] = useState(false);

  const { veri, hata, yenile } = useYukle(async (db) => {
    const siniflar = await yetkiliSiniflar(db, k);
    const idler = siniflar.map((s) => s.id);
    const ogrenciler = idler.length
      ? await db.getAllAsync<Ogrenci>(
          `SELECT o.*, s.ad AS sinif_adi FROM ogrenciler o JOIN siniflar s ON s.id = o.sinif_id
           WHERE o.sinif_id IN (${idler.map(() => '?').join(',')})
           ORDER BY s.ad, CAST(o.okul_no AS INTEGER), o.ad`,
          ...idler,
        )
      : [];
    return { siniflar, ogrenciler };
  }, String(k.id));

  if (hata) return <HataDurumu mesaj={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;

  const q = arama.trim().toLocaleLowerCase('tr');
  const liste = veri.ogrenciler.filter(
    (o) =>
      (sinif === 'hepsi' || o.sinif_id === sinif) &&
      (pasif ? !o.aktif : !!o.aktif) &&
      (!q ||
        `${o.ad} ${o.soyad}`.toLocaleLowerCase('tr').includes(q) ||
        o.okul_no === q ||
        (yonetici && q.length >= 4 && o.tc.endsWith(q))),
  );

  return (
    <Ekran>
      {yonetici ? <Buton baslik="Öğrenci ekle" ikon="add" onPress={() => router.push('/ogrenci/form')} pasif={!veri.siniflar.length} /> : null}
      <Alan
        etiket="Ara"
        value={arama}
        onChangeText={setArama}
        placeholder={yonetici ? 'Ad, soyad, öğrenci no veya TC son 4 hane' : 'Ad, soyad veya öğrenci no'}
        autoCorrect={false}
      />
      {veri.siniflar.length > 1 ? (
        <Haplar
          secenekler={[{ etiket: 'Tümü', deger: 'hepsi' as const }, ...veri.siniflar.map((s) => ({ etiket: s.ad, deger: s.id }))]}
          secili={sinif}
          onSec={(d) => setSinif(d)}
        />
      ) : null}
      {yonetici ? (
        <Haplar
          secenekler={[
            { etiket: 'Aktif', deger: 'aktif' },
            { etiket: 'Pasif', deger: 'pasif' },
          ]}
          secili={pasif ? 'pasif' : 'aktif'}
          onSec={(d) => setPasif(d === 'pasif')}
        />
      ) : null}

      {veri.siniflar.length === 0 ? (
        <Bos
          metin={yonetici ? 'Önce bir sınıf ekleyin.' : 'Size atanmış sınıf yok. Kurum yöneticinize başvurun.'}
          eylem={yonetici ? { baslik: 'Sınıf ekle', onPress: () => router.push('/kurum/siniflar') } : undefined}
        />
      ) : liste.length === 0 ? (
        <Bos
          metin={q ? `'${arama}' ile eşleşen öğrenci yok.` : 'Henüz öğrenci eklenmedi.'}
          eylem={yonetici && !q ? { baslik: 'İlk öğrenciyi ekle', onPress: () => router.push('/ogrenci/form') } : undefined}
        />
      ) : (
        <>
          <Text style={[yazi.caption, { color: renk.muted }]}>{liste.length} öğrenci</Text>
          <Kart ic={false}>
            {liste.map((o, i) => (
              <Satir
                key={o.id}
                baslik={`${o.ad} ${o.soyad}`}
                alt={[o.sinif_adi, `No ${o.okul_no}`, yonetici ? maskeTc(o.tc) : null].filter(Boolean).join(' · ')}
                son={i === liste.length - 1}
                onPress={() => router.push(`/ogrenci/${o.id}`)}
              />
            ))}
          </Kart>
        </>
      )}
    </Ekran>
  );
}
