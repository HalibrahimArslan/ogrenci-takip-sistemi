import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Alan, Bilgi, Buton, Ekran, Etiket, Haplar, Kart, Yukleniyor } from '../../components/ui';
import type { Kullanici, Rol } from '../../db/tipler';
import { bildir } from '../../lib/dialog';
import { adHatasi, sadeceRakam, telefonBicim, telefonHatasi } from '../../lib/dogrulama';
import { kullaniciKaydet, useKullanici } from '../../lib/oturum';
import { renk, yazi } from '../../theme';
import { yoneticiEkrani } from '../../components/YoneticiEkrani';
import { geriDon } from '../../lib/gezinti';

/** Öğretmen / yönetici hesabı ekle veya düzenle. Şifreyi yönetici belirler. */
function KullaniciFormu() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const db = useSQLiteContext();
  const ben = useKullanici();
  const [hazir, setHazir] = useState(!id);
  const [f, setF] = useState({ ad: '', soyad: '', kadi: '', telefon: '', rol: 'ogretmen' as Rol, aktif: true, sifre: '' });
  const [hata, setHata] = useState<Record<string, string | null>>({});
  const [bekle, setBekle] = useState(false);

  useEffect(() => {
    if (!id) return;
    db.getFirstAsync<Kullanici>('SELECT id, ad, soyad, kullanici_adi, telefon, rol, aktif FROM kullanicilar WHERE id = ?', Number(id)).then((k) => {
      if (k) setF({ ad: k.ad, soyad: k.soyad, kadi: k.kullanici_adi, telefon: k.telefon ? telefonBicim(k.telefon) : '', rol: k.rol, aktif: !!k.aktif, sifre: '' });
      setHazir(true);
    });
  }, [db, id]);

  if (!hazir) return <Yukleniyor />;
  const kendisi = Number(id) === ben.id;

  async function kaydet() {
    const kadi = f.kadi.trim().toLowerCase();
    const h: Record<string, string | null> = {
      ad: adHatasi(f.ad),
      soyad: adHatasi(f.soyad, 'Soyad'),
      kadi: /^[a-z0-9.]{3,30}$/.test(kadi) ? null : '3–30 karakter; küçük harf, rakam ve nokta.',
      telefon: f.telefon ? telefonHatasi(f.telefon) : null,
      sifre: !id || f.sifre ? (f.sifre.length < 8 ? 'Şifre en az 8 karakter olmalı.' : null) : null,
    };
    if (!h.kadi) {
      const ayni = await db.getFirstAsync('SELECT id FROM kullanicilar WHERE kullanici_adi = ? AND id != ?', kadi, Number(id ?? 0));
      if (ayni) h.kadi = 'Bu kullanıcı adı alınmış.';
    }
    setHata(h);
    if (Object.values(h).some(Boolean)) return;
    setBekle(true);
    try {
      await kullaniciKaydet(db, {
        id: id ? Number(id) : undefined,
        ad: f.ad.trim(),
        soyad: f.soyad.trim(),
        kullanici_adi: kadi,
        telefon: f.telefon ? sadeceRakam(f.telefon) : null,
        rol: kendisi ? 'yonetici' : f.rol,
        aktif: kendisi ? true : f.aktif,
        sifre: f.sifre || undefined,
      });
      if (f.sifre) bildir('Kaydedildi', `Kullanıcı adı: ${kadi}\nŞifreyi öğretmene iletin. Profil ekranından değiştirebilir.`);
      geriDon();
    } catch (e) {
      bildir('Kaydedilemedi', e instanceof Error ? e.message : String(e));
    } finally {
      setBekle(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: id ? 'Kullanıcıyı düzenle' : 'Yeni öğretmen' }} />
      <Ekran altBar={<Buton baslik="Kaydet" onPress={kaydet} yukleniyor={bekle} />}>
        <Bilgi metin="Uygulama bu telefonda çalışır. Öğretmen, bu telefonda kendi kullanıcı adı ve şifresiyle giriş yapar." />
        <Kart stil={{ gap: 12 }}>
          <Alan etiket="Ad" value={f.ad} onChangeText={(ad) => setF({ ...f, ad })} hata={hata.ad} />
          <Alan etiket="Soyad" value={f.soyad} onChangeText={(soyad) => setF({ ...f, soyad })} hata={hata.soyad} />
          <Alan etiket="Kullanıcı adı" value={f.kadi} onChangeText={(v) => setF({ ...f, kadi: v.toLowerCase() })} hata={hata.kadi} autoCapitalize="none" autoCorrect={false} />
          <Alan
            etiket="Cep telefonu (isteğe bağlı)"
            value={f.telefon}
            onChangeText={(v) => setF({ ...f, telefon: telefonBicim(v) })}
            hata={hata.telefon}
            keyboardType="phone-pad"
            placeholder="05XX XXX XX XX"
          />
          <Alan
            etiket={id ? 'Yeni şifre' : 'Şifre'}
            value={f.sifre}
            onChangeText={(sifre) => setF({ ...f, sifre })}
            hata={hata.sifre}
            autoCapitalize="none"
            yardim={id ? 'Boş bırakırsanız şifre değişmez.' : 'En az 8 karakter. Öğretmene iletin.'}
          />
          {!kendisi ? (
            <>
              <View>
                <Etiket>Rol</Etiket>
                <Haplar
                  secenekler={[
                    { etiket: 'Öğretmen', deger: 'ogretmen' as Rol },
                    { etiket: 'Yönetici', deger: 'yonetici' as Rol },
                  ]}
                  secili={f.rol}
                  onSec={(rol) => setF({ ...f, rol })}
                />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}>
                <Text style={[yazi.body, { color: renk.text }]}>Hesap aktif</Text>
                <Switch value={f.aktif} onValueChange={(aktif) => setF({ ...f, aktif })} trackColor={{ true: renk.primary }} accessibilityLabel="Hesap aktif" />
              </View>
            </>
          ) : null}
        </Kart>
      </Ekran>
    </>
  );
}

export default yoneticiEkrani(KullaniciFormu);
