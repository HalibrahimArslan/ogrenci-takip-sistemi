import type { ComponentType } from 'react';
import { useOturum } from '../lib/oturum';
import { Bos } from './ui';

/** Ekranı yalnızca yöneticiye açar; diğer rollere yetki mesajı gösterir. */
export function yoneticiEkrani<P extends object>(Ekran: ComponentType<P>) {
  return function YoneticiKapisi(props: P) {
    const { yonetici } = useOturum();
    if (!yonetici) return <Bos metin="Bu sayfayı görme yetkiniz yok." ikon="lock-closed-outline" />;
    return <Ekran {...props} />;
  };
}
