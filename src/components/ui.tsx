// Ortak bileşenler: Ekran, Buton, Alan, Kart, Rozet, Satır, Hap seçici, Boş/Hata durumları.
import { Ionicons } from '@expo/vector-icons';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { createContext, useCallback, useContext, useRef, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type HostInstance,
  type ScrollViewInstance,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bosluk, kose, renk, yazi } from '../theme';

export type IkonAdi = ComponentProps<typeof Ionicons>['name'];

// ---------- Ekran iskeleti ----------

/** Ekrandaki form alanlarının, odaklanınca klavyenin üstüne kaydırılması için. */
const KaydirmaBaglami = createContext<((alan: TextInputInstance | null) => void) | null>(null);

export function Ekran({
  children,
  altBar,
  kaydir = true,
  ustBosluk = false,
}: {
  children: ReactNode;
  altBar?: ReactNode;
  kaydir?: boolean;
  ustBosluk?: boolean;
}) {
  const ic = useSafeAreaInsets();
  // Başlık (header) varsa yüksekliği; klavye hesabında düşülür. Başlıksız ekranlarda 0.
  const baslikYuksekligi = useContext(HeaderHeightContext) ?? 0;
  const kaydirma = useRef<ScrollViewInstance>(null);
  const icerikRef = useRef<HostInstance>(null);

  // Odaklanan alanı, klavye açıldıktan sonra görünür bölgeye kaydırır.
  const alanaKaydir = useCallback((alan: TextInputInstance | null) => {
    const kaydir = () => {
      const kap = icerikRef.current;
      if (!alan || !kap) return;
      alan.measureLayout(
        kap,
        (_x: number, y: number) => kaydirma.current?.scrollTo({ y: Math.max(0, y - 96), animated: true }),
        () => {},
      );
    };
    if (Keyboard.isVisible()) {
      setTimeout(kaydir, 50);
      return;
    }
    const dinleyici = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => {
      dinleyici.remove();
      setTimeout(kaydir, Platform.OS === 'ios' ? 300 : 50);
    });
    setTimeout(() => dinleyici.remove(), 1500);
  }, []);

  const icerik = kaydir ? (
    <ScrollView
      ref={kaydirma}
      contentContainerStyle={ustBosluk ? { paddingTop: ic.top } : undefined}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
    >
      <View ref={icerikRef} style={s.ekranIcerik}>
        {children}
      </View>
    </ScrollView>
  ) : (
    <View style={{ flex: 1 }}>{children}</View>
  );
  // Expo'da Android uygulamaları kenardan kenara (edge-to-edge) çalışır; pencere klavye için
  // küçülmez. Bu yüzden iki platformda da "padding" kullanılır.
  return (
    <KaydirmaBaglami.Provider value={alanaKaydir}>
      <KeyboardAvoidingView style={s.ekran} behavior="padding" keyboardVerticalOffset={baslikYuksekligi}>
        {icerik}
        {altBar ? <View style={[s.altBar, { paddingBottom: Math.max(ic.bottom, bosluk.m) }]}>{altBar}</View> : null}
      </KeyboardAvoidingView>
    </KaydirmaBaglami.Provider>
  );
}

// ---------- Buton ----------

type ButonTuru = 'primary' | 'secondary' | 'danger' | 'text';

export function Buton({
  baslik,
  onPress,
  tur = 'primary',
  yukleniyor,
  pasif,
  ikon,
  stil,
}: {
  baslik: string;
  onPress: () => void;
  tur?: ButonTuru;
  yukleniyor?: boolean;
  pasif?: boolean;
  ikon?: IkonAdi;
  stil?: StyleProp<ViewStyle>;
}) {
  const kapali = pasif || yukleniyor;
  const yaziRengi = tur === 'primary' ? '#FFFFFF' : tur === 'danger' ? renk.danger : renk.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!kapali, busy: !!yukleniyor }}
      disabled={kapali}
      onPress={onPress}
      style={({ pressed }) => [
        s.buton,
        tur === 'primary' && { backgroundColor: renk.primary },
        tur === 'secondary' && { borderWidth: 1, borderColor: renk.primary, backgroundColor: renk.surface },
        tur === 'danger' && { borderWidth: 1, borderColor: renk.danger, backgroundColor: renk.surface },
        tur === 'text' && { height: 44, paddingHorizontal: bosluk.s },
        kapali && { opacity: 0.5 },
        pressed && { opacity: 0.8 },
        stil,
      ]}
    >
      {yukleniyor ? (
        <ActivityIndicator color={yaziRengi} />
      ) : (
        <View style={s.satirOrta}>
          {ikon ? <Ionicons name={ikon} size={18} color={yaziRengi} style={{ marginRight: 6 }} /> : null}
          <Text style={[yazi.label, { color: yaziRengi, fontWeight: '600', fontSize: 16 }]}>{baslik}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function IkonButon({ ikon, etiket, onPress, renkKodu = renk.primary }: { ikon: IkonAdi; etiket: string; onPress: () => void; renkKodu?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiket}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [s.ikonButon, pressed && { backgroundColor: renk.neutralSoft }]}
    >
      <Ionicons name={ikon} size={22} color={renkKodu} />
    </Pressable>
  );
}

// ---------- Form alanları ----------

export function Alan({
  etiket,
  hata,
  yardim,
  cokSatir,
  style,
  ...props
}: TextInputProps & { etiket: string; hata?: string | null; yardim?: string; cokSatir?: boolean }) {
  const ref = useRef<TextInputInstance>(null);
  const alanaKaydir = useContext(KaydirmaBaglami);
  return (
    <View style={s.alanKap}>
      <Text style={[yazi.label, { color: renk.text }]}>{etiket}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor="#9CA3AF"
        multiline={cokSatir}
        textAlignVertical={cokSatir ? 'top' : 'center'}
        accessibilityLabel={etiket}
        style={[s.alan, cokSatir && s.alanCok, !!hata && { borderColor: renk.danger, borderWidth: 2 }, style]}
        {...props}
        onFocus={(e) => {
          alanaKaydir?.(ref.current);
          props.onFocus?.(e);
        }}
      />
      {hata ? (
        <View style={s.satirOrta}>
          <Ionicons name="alert-circle" size={14} color={renk.danger} />
          <Text style={[yazi.caption, { color: renk.danger, marginLeft: 4, fontSize: 13 }]}>{hata}</Text>
        </View>
      ) : yardim ? (
        <Text style={[yazi.caption, { color: renk.muted }]}>{yardim}</Text>
      ) : null}
    </View>
  );
}

export function Etiket({ children }: { children: ReactNode }) {
  return <Text style={[yazi.label, { color: renk.text, marginBottom: 6 }]}>{children}</Text>;
}

/** Hap şeklinde seçim düğmeleri. Tekli veya çoklu seçim. */
export function Haplar<T extends string | number>({
  secenekler,
  secili,
  onSec,
  hata,
}: {
  secenekler: { etiket: string; deger: T }[];
  secili: T[] | T | null;
  onSec: (deger: T) => void;
  hata?: string | null;
}) {
  const seciliMi = (d: T) => (Array.isArray(secili) ? secili.includes(d) : secili === d);
  return (
    <View style={{ gap: 6 }}>
      <View style={s.haplar}>
        {secenekler.map((o) => {
          const acik = seciliMi(o.deger);
          return (
            <Pressable
              key={String(o.deger)}
              accessibilityRole="button"
              accessibilityState={{ selected: acik }}
              onPress={() => onSec(o.deger)}
              style={[s.hap, acik && { backgroundColor: renk.primary, borderColor: renk.primary }, !!hata && !acik && { borderColor: renk.danger }]}
            >
              <Text style={[yazi.label, { color: acik ? '#FFFFFF' : '#374151', fontWeight: '600' }]}>{o.etiket}</Text>
            </Pressable>
          );
        })}
      </View>
      {hata ? <Text style={[yazi.caption, { color: renk.danger, fontSize: 13 }]}>{hata}</Text> : null}
    </View>
  );
}

// ---------- Kart, rozet, satır ----------

export function Kart({ children, stil, ic = true }: { children: ReactNode; stil?: StyleProp<ViewStyle>; ic?: boolean }) {
  return <View style={[s.kart, ic && { padding: bosluk.l }, stil]}>{children}</View>;
}

const ROZET = {
  basari: [renk.successSoft, '#166534'],
  uyari: [renk.warningSoft, '#92400E'],
  hata: ['#FEE2E2', '#991B1B'],
  bilgi: [renk.primarySoft, '#1E3A8A'],
  notr: [renk.neutralSoft, '#374151'],
} as const;

export function Rozet({ metin, ton = 'notr' }: { metin: string; ton?: keyof typeof ROZET }) {
  const [zemin, yaziRenk] = ROZET[ton];
  return (
    <View style={[s.rozet, { backgroundColor: zemin }]}>
      <Text style={[yazi.caption, { color: yaziRenk, fontWeight: '600' }]}>{metin}</Text>
    </View>
  );
}

export function Satir({
  baslik,
  alt,
  sag,
  onPress,
  sol,
  son,
}: {
  baslik: string;
  alt?: string | null;
  sag?: ReactNode;
  sol?: ReactNode;
  onPress?: () => void;
  son?: boolean;
}) {
  const metin = (
    <>
      {sol}
      <View style={{ flex: 1 }}>
        <Text style={[yazi.body, { color: renk.text, fontWeight: '500' }]} numberOfLines={1}>
          {baslik}
        </Text>
        {alt ? (
          <Text style={[yazi.caption, { color: renk.muted, fontSize: 13 }]} numberOfLines={2}>
            {alt}
          </Text>
        ) : null}
      </View>
    </>
  );
  const kenar = [s.satir, son && { borderBottomWidth: 0 }];
  if (!onPress) {
    return (
      <View style={kenar}>
        {metin}
        {sag}
      </View>
    );
  }
  // Sağdaki butonlar, satırın dokunma alanının dışında kalır (iç içe buton olmasın).
  return (
    <View style={[kenar, { paddingHorizontal: 0, paddingVertical: 0 }]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [s.satirDokun, pressed && { backgroundColor: renk.background }]}
      >
        {metin}
        {!sag ? <Ionicons name="chevron-forward" size={18} color={renk.muted} /> : null}
      </Pressable>
      {sag ? <View style={{ paddingRight: bosluk.l }}>{sag}</View> : null}
    </View>
  );
}

export function Bolum({ baslik, sag }: { baslik: string; sag?: ReactNode }) {
  return (
    <View style={[s.satirOrta, { justifyContent: 'space-between', marginTop: bosluk.s, minHeight: 32 }]}>
      <Text style={[yazi.heading, { color: renk.text }]}>{baslik}</Text>
      {sag}
    </View>
  );
}

export function Bilgi({ metin, ton = 'bilgi' }: { metin: string; ton?: 'bilgi' | 'basari' | 'uyari' | 'hata' }) {
  const [zemin, yaziRenk] = ROZET[ton];
  return (
    <View style={[s.bilgi, { backgroundColor: zemin }]}>
      <Text style={[yazi.label, { color: yaziRenk, fontWeight: '400' }]}>{metin}</Text>
    </View>
  );
}

// ---------- Durum bileşenleri ----------

export function Bos({ metin, ikon = 'file-tray-outline', eylem }: { metin: string; ikon?: IkonAdi; eylem?: { baslik: string; onPress: () => void } }) {
  return (
    <View style={s.bos}>
      <Ionicons name={ikon} size={40} color={renk.border} />
      <Text style={[yazi.body, { color: renk.muted, textAlign: 'center' }]}>{metin}</Text>
      {eylem ? <Buton baslik={eylem.baslik} onPress={eylem.onPress} tur="secondary" /> : null}
    </View>
  );
}

export function Yukleniyor() {
  return (
    <View style={s.bos}>
      <ActivityIndicator color={renk.primary} />
    </View>
  );
}

export function HataDurumu({ mesaj, tekrar }: { mesaj: string; tekrar: () => void }) {
  return (
    <View style={s.bos}>
      <Ionicons name="warning-outline" size={40} color={renk.danger} />
      <Text style={[yazi.heading, { color: renk.text }]}>Bir şeyler ters gitti</Text>
      <Text style={[yazi.label, { color: renk.muted, textAlign: 'center' }]}>{mesaj}</Text>
      <Buton baslik="Tekrar dene" onPress={tekrar} tur="secondary" />
    </View>
  );
}

export const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.background },
  ekranIcerik: { padding: bosluk.l, gap: bosluk.m, paddingBottom: bosluk.xxl },
  altBar: {
    backgroundColor: renk.surface,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: bosluk.l,
    paddingTop: bosluk.m,
    gap: bosluk.s,
  },
  buton: {
    height: 48,
    borderRadius: kose.alan,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: bosluk.l,
  },
  ikonButon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  satirOrta: { flexDirection: 'row', alignItems: 'center' },
  alanKap: { gap: 6 },
  alan: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: renk.border,
    borderRadius: kose.alan,
    paddingHorizontal: bosluk.m,
    fontSize: 16,
    color: renk.text,
    backgroundColor: renk.surface,
  },
  alanCok: { minHeight: 96, paddingTop: bosluk.m, paddingBottom: bosluk.m },
  haplar: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  hap: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: kose.rozet,
    borderWidth: 1,
    borderColor: renk.border,
    backgroundColor: renk.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kart: {
    backgroundColor: renk.surface,
    borderRadius: kose.kart,
    shadowColor: '#111827',
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
    overflow: 'hidden',
  },
  rozet: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: kose.rozet, alignSelf: 'flex-start' },
  satir: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.s,
    paddingHorizontal: bosluk.l,
    paddingVertical: bosluk.s,
    borderBottomWidth: 1,
    borderBottomColor: renk.divider,
    backgroundColor: renk.surface,
  },
  satirDokun: {
    flex: 1,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.s,
    paddingHorizontal: bosluk.l,
    paddingVertical: bosluk.s,
  },
  bilgi: { borderRadius: kose.alan, padding: bosluk.m },
  bos: { alignItems: 'center', justifyContent: 'center', gap: bosluk.m, padding: bosluk.xl },
});
