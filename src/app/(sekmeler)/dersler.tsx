import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { Bos, Buton, Ekran, Haplar, HataDurumu, Kart, Satir, Yukleniyor } from '../../components/ui';
import { dersKayitlari, siniflariGetir } from '../../db/sorgular';
import { useKullanici, useOturum } from '../../lib/oturum';
import { uzunTarih } from '../../lib/tarih';
import { useYukle } from '../../lib/useYukle';
import { renk, yazi } from '../../theme';

/** Ders takibi: işlenen konu ve ödev kayıtları. Öğretmen kendi kayıtlarını, yönetici hepsini görür. */
export default function Dersler() {
  const k = useKullanici();
  const { yonetici } = useOturum();
  const [sinif, setSinif] = useState<number | 'hepsi'>('hepsi');

  const { veri, hata, yenile } = useYukle(async (db) => {
    const kayitlar = await dersKayitlari(db, yonetici ? undefined : k.id);
    const siniflar = await siniflariGetir(db);
    return { kayitlar, siniflar };
  }, String(k.id));

  if (hata) return <HataDurumu mesaj={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;

  const liste = veri.kayitlar.filter((d) => sinif === 'hepsi' || d.sinif_id === sinif);
  // Tarihe göre grupla
  const gruplar = new Map<string, typeof liste>();
  liste.forEach((d) => gruplar.set(d.tarih, [...(gruplar.get(d.tarih) ?? []), d]));

  return (
    <Ekran>
      <Buton baslik="Ders kaydı ekle" ikon="add" onPress={() => router.push('/ders/kayit')} />
      {yonetici && veri.siniflar.length > 1 ? (
        <Haplar
          secenekler={[{ etiket: 'Tümü', deger: 'hepsi' as const }, ...veri.siniflar.map((s) => ({ etiket: s.ad, deger: s.id }))]}
          secili={sinif}
          onSec={setSinif}
        />
      ) : null}
      {liste.length === 0 ? (
        <Bos metin="Henüz ders kaydı yok. Derste işlenen konuyu ve ödevi buradan girebilirsiniz." ikon="book-outline" />
      ) : (
        [...gruplar.entries()].map(([tarih, kayitlar]) => (
          <Kart key={tarih} ic={false}>
            <Text style={[yazi.label, { color: renk.muted, paddingHorizontal: 16, paddingTop: 12 }]}>{uzunTarih(tarih)}</Text>
            {kayitlar.map((d, i) => (
              <Satir
                key={d.id}
                baslik={`${d.ders_saati}. ders · ${d.ders_adi} · ${d.sinif_adi}`}
                alt={[d.konu, d.odev ? `Ödev: ${d.odev}` : null, yonetici ? d.ogretmen_adi : null].filter(Boolean).join(' · ')}
                son={i === kayitlar.length - 1}
                onPress={() => router.push(`/ders/kayit?id=${d.id}`)}
              />
            ))}
          </Kart>
        ))
      )}
    </Ekran>
  );
}
