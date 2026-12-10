import { router, Stack } from 'expo-router';
import { Bos, Buton, Ekran, HataDurumu, Kart, Rozet, Satir, Yukleniyor } from '../../components/ui';
import { kullanicilariGetir, siniflariGetir } from '../../db/sorgular';
import { telefonBicim } from '../../lib/dogrulama';
import { useYukle } from '../../lib/useYukle';
import { yoneticiEkrani } from '../../components/YoneticiEkrani';

/** Y8 · Öğretmenler (ve diğer yöneticiler). */
function Ogretmenler() {
  const { veri, hata, yenile } = useYukle(async (db) => ({ kullanicilar: await kullanicilariGetir(db), siniflar: await siniflariGetir(db) }));
  if (hata) return <HataDurumu mesaj={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;

  return (
    <>
      <Stack.Screen options={{ title: 'Öğretmenler' }} />
      <Ekran>
        <Buton baslik="Öğretmen ekle" ikon="add" onPress={() => router.push('/kurum/kullanici')} />
        {veri.kullanicilar.length === 0 ? (
          <Bos metin="Henüz kullanıcı yok." />
        ) : (
          <Kart ic={false}>
            {veri.kullanicilar.map((k, i) => {
              const siniflari = veri.siniflar.filter((s) => s.sinif_ogretmeni_id === k.id).map((s) => s.ad);
              return (
                <Satir
                  key={k.id}
                  baslik={`${k.ad} ${k.soyad}`}
                  alt={[k.kullanici_adi, k.telefon ? telefonBicim(k.telefon) : null, siniflari.length ? siniflari.join(', ') : null].filter(Boolean).join(' · ')}
                  son={i === veri.kullanicilar.length - 1}
                  onPress={() => router.push(`/kurum/kullanici?id=${k.id}`)}
                  sag={!k.aktif ? <Rozet metin="Pasif" ton="hata" /> : k.rol === 'yonetici' ? <Rozet metin="Yönetici" ton="bilgi" /> : undefined}
                />
              );
            })}
          </Kart>
        )}
      </Ekran>
    </>
  );
}

export default yoneticiEkrani(Ogretmenler);
