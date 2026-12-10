import * as Crypto from 'expo-crypto';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Kullanici, OkulAyar, Rol } from '../db/tipler';

const KULLANICI_ALANLARI = 'id, ad, soyad, kullanici_adi, telefon, rol, aktif';

export async function sifreHash(sifre: string, tuz: string) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${tuz}:${sifre}`);
}

export async function kullaniciKaydet(
  db: SQLiteDatabase,
  k: { id?: number; ad: string; soyad: string; kullanici_adi: string; telefon: string | null; rol: Rol; aktif: boolean; sifre?: string },
): Promise<number> {
  if (k.id) {
    await db.runAsync(
      'UPDATE kullanicilar SET ad = ?, soyad = ?, kullanici_adi = ?, telefon = ?, rol = ?, aktif = ? WHERE id = ?',
      k.ad, k.soyad, k.kullanici_adi, k.telefon, k.rol, k.aktif ? 1 : 0, k.id,
    );
    if (k.sifre) await sifreDegistir(db, k.id, k.sifre);
    return k.id;
  }
  const tuz = Crypto.randomUUID();
  const hash = await sifreHash(k.sifre ?? '', tuz);
  const r = await db.runAsync(
    'INSERT INTO kullanicilar (ad, soyad, kullanici_adi, telefon, sifre_hash, tuz, rol, aktif) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    k.ad, k.soyad, k.kullanici_adi, k.telefon, hash, tuz, k.rol, k.aktif ? 1 : 0,
  );
  return r.lastInsertRowId;
}

export async function sifreDegistir(db: SQLiteDatabase, id: number, sifre: string) {
  const tuz = Crypto.randomUUID();
  await db.runAsync('UPDATE kullanicilar SET sifre_hash = ?, tuz = ? WHERE id = ?', await sifreHash(sifre, tuz), tuz, id);
}

export async function sifreDogruMu(db: SQLiteDatabase, id: number, sifre: string) {
  const s = await db.getFirstAsync<{ sifre_hash: string; tuz: string }>('SELECT sifre_hash, tuz FROM kullanicilar WHERE id = ?', id);
  return !!s && (await sifreHash(sifre, s.tuz)) === s.sifre_hash;
}

async function oturumOku(db: SQLiteDatabase) {
  const okul = await db.getFirstAsync<OkulAyar>('SELECT okul_adi, aktif_kullanici_id FROM okul_ayarlari WHERE id = 1');
  const kullanici = okul?.aktif_kullanici_id
    ? await db.getFirstAsync<Kullanici>(`SELECT ${KULLANICI_ALANLARI} FROM kullanicilar WHERE id = ? AND aktif = 1`, okul.aktif_kullanici_id)
    : null;
  return { okul, kullanici };
}

interface OturumDegeri {
  hazir: boolean;
  okul: OkulAyar | null;
  kullanici: Kullanici | null;
  yonetici: boolean;
  girisYap: (kullaniciAdi: string, sifre: string) => Promise<string | null>;
  cikisYap: () => Promise<void>;
  kurulumYap: (okulAdi: string, yonetici: { ad: string; soyad: string; kullanici_adi: string; sifre: string }) => Promise<void>;
  yenile: () => Promise<void>;
}

const OturumBaglami = createContext<OturumDegeri | null>(null);

export function OturumSaglayici({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [hazir, setHazir] = useState(false);
  const [okul, setOkul] = useState<OkulAyar | null>(null);
  const [kullanici, setKullanici] = useState<Kullanici | null>(null);
  const [hataliDeneme, setHataliDeneme] = useState({ adet: 0, kilit: 0 });

  const uygula = useCallback((d: { okul: OkulAyar | null; kullanici: Kullanici | null }) => {
    setOkul(d.okul);
    setKullanici(d.kullanici);
    setHazir(true);
  }, []);

  const yenile = useCallback(async () => uygula(await oturumOku(db)), [db, uygula]);

  useEffect(() => {
    oturumOku(db).then(uygula);
  }, [db, uygula]);

  const girisYap = useCallback(
    async (kullaniciAdi: string, sifre: string) => {
      if (Date.now() < hataliDeneme.kilit) return 'Çok fazla deneme. 5 dakika sonra tekrar deneyin.';
      const k = await db.getFirstAsync<Kullanici & { sifre_hash: string; tuz: string }>(
        `SELECT ${KULLANICI_ALANLARI}, sifre_hash, tuz FROM kullanicilar WHERE kullanici_adi = ? AND aktif = 1`,
        kullaniciAdi.trim().toLowerCase(),
      );
      if (!k || (await sifreHash(sifre, k.tuz)) !== k.sifre_hash) {
        const adet = hataliDeneme.adet + 1;
        setHataliDeneme(adet >= 5 ? { adet: 0, kilit: Date.now() + 5 * 60_000 } : { adet, kilit: 0 });
        return adet >= 5 ? 'Çok fazla deneme. 5 dakika sonra tekrar deneyin.' : 'Kullanıcı adı veya şifre hatalı.';
      }
      setHataliDeneme({ adet: 0, kilit: 0 });
      await db.runAsync('UPDATE okul_ayarlari SET aktif_kullanici_id = ? WHERE id = 1', k.id);
      await yenile();
      return null;
    },
    [db, hataliDeneme, yenile],
  );

  const cikisYap = useCallback(async () => {
    await db.runAsync('UPDATE okul_ayarlari SET aktif_kullanici_id = NULL WHERE id = 1');
    await yenile();
  }, [db, yenile]);

  const kurulumYap = useCallback<OturumDegeri['kurulumYap']>(
    async (okulAdi, y) => {
      await db.withTransactionAsync(async () => {
        const id = await kullaniciKaydet(db, {
          ad: y.ad, soyad: y.soyad, kullanici_adi: y.kullanici_adi, telefon: null, rol: 'yonetici', aktif: true, sifre: y.sifre,
        });
        await db.runAsync('INSERT OR REPLACE INTO okul_ayarlari (id, okul_adi, aktif_kullanici_id) VALUES (1, ?, ?)', okulAdi, id);
      });
      await yenile();
    },
    [db, yenile],
  );

  const deger = useMemo(
    () => ({ hazir, okul, kullanici, yonetici: kullanici?.rol === 'yonetici', girisYap, cikisYap, kurulumYap, yenile }),
    [hazir, okul, kullanici, girisYap, cikisYap, kurulumYap, yenile],
  );

  return <OturumBaglami.Provider value={deger}>{children}</OturumBaglami.Provider>;
}

export function useOturum() {
  const d = useContext(OturumBaglami);
  if (!d) throw new Error('useOturum, OturumSaglayici içinde kullanılmalı');
  return d;
}

/** Giriş yapmış kullanıcıyı döndürür (yalnızca korumalı ekranlarda kullanılır). */
export function useKullanici(): Kullanici {
  const { kullanici } = useOturum();
  if (!kullanici) throw new Error('Oturum yok');
  return kullanici;
}
