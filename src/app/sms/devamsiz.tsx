import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Alan, Bilgi, Bos, Buton, Ekran, HataDurumu, Kart, Rozet, Yukleniyor } from '../../components/ui';
import { ogrenciVelileri, smsKaydet } from '../../db/sorgular';
import type { Veli } from '../../db/tipler';
import { bildir } from '../../lib/dialog';
import { telefonBicim } from '../../lib/dogrulama';
import { useKullanici, useOturum } from '../../lib/oturum';
import { DEVAMSIZLIK_SABLONU, sablonDoldur, smsAc, smsOzet, sonucMetni } from '../../lib/sms';
import { kisaTarih } from '../../lib/tarih';
import { useYukle } from '../../lib/useYukle';
import { renk, yazi } from '../../theme';
import { geriDon } from '../../lib/gezinti';

type Durum = 'bekliyor' | 'gonderildi' | 'acildi' | 'iptal';

/** Ö3 · Devamsızlara SMS: her öğrenci için velilerine ayrı mesaj, telefonun SMS uygulamasıyla. */
export default function DevamsizSms() {
  const p = useLocalSearchParams<{ sinifId: string; tarih: string }>();
  const sinifId = Number(p.sinifId);
  const tarih = p.tarih;
  const db = useSQLiteContext();
  const k = useKullanici();
  const { kurum } = useOturum();
  const [sablon, setSablon] = useState(DEVAMSIZLIK_SABLONU);
  // Ekranda yapılan değişiklikler (işaretler ve bu oturumdaki gönderim sonuçları)
  const [secimDegisen, setSecim] = useState<Record<string, boolean>>({});
  const [durumDegisen, setDurum] = useState<Record<number, Durum>>({});
  const [aciliyor, setAciliyor] = useState(false);

  const { veri, hata, yenile } = useYukle(async (d) => {
    const sinif = await d.getFirstAsync<{ ad: string }>('SELECT ad FROM siniflar WHERE id = ?', sinifId);
    const ogrenciler = await d.getAllAsync<{ id: number; ad: string; soyad: string; son_sonuc: string | null }>(
      `SELECT o.id, o.ad, o.soyad,
         (SELECT sonuc FROM sms_kayitlari s WHERE s.ogrenci_id = o.id AND s.tur = 'devamsizlik' AND s.ilgili_tarih = y.tarih
          ORDER BY s.id DESC LIMIT 1) AS son_sonuc
       FROM yoklamalar y JOIN ogrenciler o ON o.id = y.ogrenci_id
       WHERE o.sinif_id = ? AND y.tarih = ? AND y.durum = 'Y'
       ORDER BY CAST(o.okul_no AS INTEGER), o.ad`,
      sinifId,
      tarih,
    );
    const veliler: Record<number, Veli[]> = {};
    for (const o of ogrenciler) veliler[o.id] = await ogrenciVelileri(d, o.id);
    return { sinif, ogrenciler, veliler };
  }, `${sinifId}-${tarih}`);

  if (hata) return <HataDurumu mesaj={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;

  // Varsayılan: SMS alan veliler işaretli; daha önce açılmış öğrenciler tamamlandı sayılır.
  const secim: Record<string, boolean> = {};
  const durum: Record<number, Durum> = {};
  for (const o of veri.ogrenciler) {
    veri.veliler[o.id].forEach((v) => {
      const a = `${o.id}-${v.id}`;
      secim[a] = secimDegisen[a] ?? !!v.sms_alsin;
    });
    durum[o.id] = durumDegisen[o.id] ?? (o.son_sonuc as Durum | null) ?? 'bekliyor';
  }

  const kurumAdi = kurum?.kurum_adi ?? '';
  const metinFor = (o: { ad: string; soyad: string }) =>
    sablonDoldur(sablon, { ad_soyad: `${o.ad} ${o.soyad}`, tarih: kisaTarih(tarih), kurum_adi: kurumAdi });
  const secilenVeliler = (ogrId: number) => veri.veliler[ogrId].filter((v) => secim[`${ogrId}-${v.id}`]);
  const gonderilebilir = veri.ogrenciler.filter((o) => secilenVeliler(o.id).length > 0);
  const sira = gonderilebilir.filter((o) => durum[o.id] === 'bekliyor' || durum[o.id] === 'iptal');
  const siradaki = sira[0];
  const tamam = gonderilebilir.length - sira.length;

  async function gonder(o: { id: number; ad: string; soyad: string }) {
    const veliler = secilenVeliler(o.id);
    if (!veliler.length) return;
    const metin = metinFor(o);
    setAciliyor(true);
    try {
      const sonuc = await smsAc(veliler.map((v) => v.telefon), metin);
      if (sonuc === 'yok') return bildir('SMS gönderilemiyor', 'Bu cihaz SMS gönderemiyor.');
      for (const v of veliler) {
        await smsKaydet(db, { gonderenId: k.id, veliId: v.id, ogrenciId: o.id, telefon: v.telefon, metin, tur: 'devamsizlik', ilgiliTarih: tarih, sonuc });
      }
      setDurum((d) => ({ ...d, [o.id]: sonuc }));
    } finally {
      setAciliyor(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Velilere SMS' }} />
      <Ekran
        altBar={
          veri.ogrenciler.length ? (
            siradaki ? (
              <>
                <Text style={[yazi.caption, { color: renk.muted, fontSize: 13 }]}>
                  Sıradaki: {siradaki.ad} {siradaki.soyad} ({secilenVeliler(siradaki.id).length} veli)
                  {Platform.OS === 'android' ? ' · Gönderdikten sonra uygulamaya dönün.' : ''}
                </Text>
                <Buton
                  baslik={`SMS uygulamasını aç (${tamam + 1}/${gonderilebilir.length})`}
                  onPress={() => gonder(siradaki)}
                  yukleniyor={aciliyor}
                />
              </>
            ) : (
              <Buton baslik="Bitti" onPress={() => geriDon()} />
            )
          ) : undefined
        }
      >
        <Text style={[yazi.label, { color: renk.muted, fontWeight: '400' }]}>
          {veri.sinif?.ad} · {kisaTarih(tarih)} · {veri.ogrenciler.length} öğrenci gelmedi
        </Text>
        {veri.ogrenciler.length === 0 ? (
          <Bos metin="Bu tarihte gelmeyen öğrenci yok." ikon="checkmark-circle-outline" />
        ) : (
          <>
            {!siradaki && gonderilebilir.length ? <Bilgi ton="basari" metin={`${gonderilebilir.length} öğrencinin velileri için SMS ekranı açıldı.`} /> : null}
            <Alan etiket="Mesaj" value={sablon} onChangeText={setSablon} cokSatir yardim={`Öğrenci adı her mesajda otomatik yazılır · ${smsOzet(metinFor(veri.ogrenciler[0]))}`} />
            <Kart stil={{ gap: 4, backgroundColor: renk.primarySoft }}>
              <Text style={[yazi.caption, { color: '#1E3A8A', fontWeight: '600' }]}>Örnek mesaj</Text>
              <Text style={[yazi.label, { color: '#1E3A8A', fontWeight: '400' }]}>{metinFor(veri.ogrenciler[0])}</Text>
            </Kart>
            <Text style={[yazi.heading, { color: renk.text, marginTop: 8 }]}>Alıcılar</Text>
            {veri.ogrenciler.map((o) => {
              const d = durum[o.id] ?? 'bekliyor';
              const veliler = veri.veliler[o.id];
              return (
                <Kart key={o.id} stil={[{ gap: 8 }, siradaki?.id === o.id && { borderWidth: 2, borderColor: renk.primary }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={[yazi.body, { color: renk.text, fontWeight: '600' }]}>
                      {o.ad} {o.soyad}
                    </Text>
                    <Rozet
                      metin={d === 'bekliyor' ? 'Gönderilmedi' : `${sonucMetni[d]}${d === 'iptal' ? '' : ' ✓'}`}
                      ton={d === 'bekliyor' ? 'notr' : d === 'iptal' ? 'uyari' : 'basari'}
                    />
                  </View>
                  {veliler.length === 0 ? (
                    <Text style={[yazi.label, { color: renk.danger }]}>Kayıtlı telefon yok, bu öğrenci atlanır.</Text>
                  ) : (
                    veliler.map((v) => {
                      const anahtar = `${o.id}-${v.id}`;
                      const acik = !!secim[anahtar];
                      return (
                        <Pressable
                          key={v.id}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: acik }}
                          onPress={() => setSecim((s) => ({ ...s, [anahtar]: !acik }))}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, opacity: v.sms_alsin ? 1 : 0.6 }}
                        >
                          <Ionicons name={acik ? 'checkbox' : 'square-outline'} size={24} color={acik ? renk.primary : renk.muted} />
                          <Text style={[yazi.label, { color: renk.text, fontWeight: '400', flex: 1 }]}>
                            {v.ad} {v.soyad} · {v.yakinlik} · {telefonBicim(v.telefon)}
                            {v.sms_alsin ? '' : ' (SMS istemiyor)'}
                          </Text>
                        </Pressable>
                      );
                    })
                  )}
                  {d !== 'bekliyor' && veliler.length ? (
                    <Buton baslik="Tekrar aç" tur="text" onPress={() => gonder(o)} stil={{ alignSelf: 'flex-start' }} />
                  ) : null}
                </Kart>
              );
            })}
          </>
        )}
      </Ekran>
    </>
  );
}
