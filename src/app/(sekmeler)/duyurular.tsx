import { router } from 'expo-router';
import { Bos, Buton, Ekran, HataDurumu, Kart, Satir, Yukleniyor } from '../../components/ui';
import { duyurulariGetir } from '../../db/sorgular';
import { useKullanici, useOturum } from '../../lib/oturum';
import { tarihSaat } from '../../lib/tarih';
import { useYukle } from '../../lib/useYukle';

/** Ö7 · Duyurular. Öğretmen kendi duyurularını, yönetici hepsini görür. */
export default function Duyurular() {
  const k = useKullanici();
  const { yonetici } = useOturum();
  const { veri, hata, yenile } = useYukle((db) => duyurulariGetir(db, yonetici ? undefined : k.id), String(k.id));

  if (hata) return <HataDurumu mesaj={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;

  return (
    <Ekran>
      <Buton baslik="Yeni duyuru" ikon="add" onPress={() => router.push('/duyuru/yeni')} />
      {veri.length === 0 ? (
        <Bos metin="Henüz duyuru yok." ikon="megaphone-outline" />
      ) : (
        <Kart ic={false}>
          {veri.map((d, i) => (
            <Satir
              key={d.id}
              baslik={d.baslik}
              alt={[d.hedef || '—', tarihSaat(d.olusturma), `${d.sms_sayisi ?? 0} SMS açıldı`, yonetici ? d.yazar_adi : null].filter(Boolean).join(' · ')}
              son={i === veri.length - 1}
              onPress={() => router.push(`/sms/toplu?duyuruId=${d.id}`)}
            />
          ))}
        </Kart>
      )}
    </Ekran>
  );
}
