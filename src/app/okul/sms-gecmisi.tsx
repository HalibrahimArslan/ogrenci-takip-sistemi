import { Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Bilgi, Bos, Ekran, Haplar, HataDurumu, Kart, Rozet, Yukleniyor } from '../../components/ui';
import { telefonBicim } from '../../lib/dogrulama';
import { sonucMetni } from '../../lib/sms';
import { tarihSaat } from '../../lib/tarih';
import { useYukle } from '../../lib/useYukle';
import { renk, yazi } from '../../theme';
import { yoneticiEkrani } from '../../components/YoneticiEkrani';

const TURLER = { devamsizlik: 'Devamsızlık', duyuru: 'Duyuru', odev: 'Ödev' } as const;
type Tur = keyof typeof TURLER;

interface Kayit {
  id: number;
  tarih: string;
  tur: Tur;
  sonuc: string;
  metin: string;
  telefon: string;
  veli: string | null;
  ogrenci: string | null;
  gonderen: string | null;
}

/** Y9 · SMS geçmişi (son 300 kayıt). */
function SmsGecmisi() {
  const [tur, setTur] = useState<Tur | 'hepsi'>('hepsi');
  const [acik, setAcik] = useState<number | null>(null);
  const { veri, hata, yenile } = useYukle((db) =>
    db.getAllAsync<Kayit>(`
      SELECT s.id, s.tarih, s.tur, s.sonuc, s.metin, s.telefon,
        v.ad || ' ' || v.soyad AS veli, o.ad || ' ' || o.soyad AS ogrenci, k.ad || ' ' || k.soyad AS gonderen
      FROM sms_kayitlari s
      LEFT JOIN veliler v ON v.id = s.veli_id LEFT JOIN ogrenciler o ON o.id = s.ogrenci_id
      LEFT JOIN kullanicilar k ON k.id = s.gonderen_id
      ORDER BY s.id DESC LIMIT 300`),
  );
  if (hata) return <HataDurumu mesaj={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;
  const liste = veri.filter((s) => tur === 'hepsi' || s.tur === tur);

  return (
    <>
      <Stack.Screen options={{ title: 'SMS geçmişi' }} />
      <Ekran>
        <Bilgi metin="Mesajlar telefonun SMS uygulamasından gider; iletim durumu uygulamaya bildirilmez." />
        <Haplar
          secenekler={[{ etiket: 'Tümü', deger: 'hepsi' as const }, ...(Object.keys(TURLER) as Tur[]).map((t) => ({ etiket: TURLER[t], deger: t }))]}
          secili={tur}
          onSec={setTur}
        />
        {liste.length === 0 ? (
          <Bos metin="Henüz SMS kaydı yok." ikon="chatbubbles-outline" />
        ) : (
          <Kart ic={false}>
            {liste.map((s) => (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                onPress={() => setAcik(acik === s.id ? null : s.id)}
                style={{ padding: 16, gap: 4, borderBottomWidth: 1, borderBottomColor: renk.divider }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={[yazi.label, { color: renk.text, flex: 1 }]} numberOfLines={1}>
                    {s.veli ?? telefonBicim(s.telefon)}
                    {s.ogrenci ? ` · ${s.ogrenci}` : ''}
                  </Text>
                  <Rozet metin={TURLER[s.tur]} ton={s.tur === 'devamsizlik' ? 'hata' : 'bilgi'} />
                </View>
                <Text style={[yazi.caption, { color: renk.muted }]}>
                  {tarihSaat(s.tarih)} · {s.gonderen ?? '—'} · {sonucMetni[s.sonuc] ?? s.sonuc}
                </Text>
                {acik === s.id ? <Text style={[yazi.label, { color: renk.text, fontWeight: '400', marginTop: 4 }]}>{s.metin}</Text> : null}
              </Pressable>
            ))}
          </Kart>
        )}
      </Ekran>
    </>
  );
}

export default yoneticiEkrani(SmsGecmisi);
