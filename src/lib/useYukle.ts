import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

/**
 * Ekran her öne geldiğinde veriyi veritabanından yeniden okur.
 * `anahtar` değişince de yeniden yükler (ör. filtre veya parametre).
 */
export function useYukle<T>(yukleyici: (db: SQLiteDatabase) => Promise<T>, anahtar: string = '') {
  const db = useSQLiteContext();
  const [veri, setVeri] = useState<T | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const fn = useRef(yukleyici);
  useLayoutEffect(() => {
    fn.current = yukleyici;
  });

  const yukle = useCallback(async () => {
    try {
      setHata(null);
      setVeri(await fn.current(db));
    } catch (e) {
      setHata(e instanceof Error ? e.message : String(e));
    }
    // anahtar değişince yeni bir yükleme fonksiyonu oluşsun
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, anahtar]);

  useFocusEffect(
    useCallback(() => {
      yukle();
    }, [yukle]),
  );

  return { veri, hata, yukleniyor: veri === null && !hata, yenile: yukle };
}
