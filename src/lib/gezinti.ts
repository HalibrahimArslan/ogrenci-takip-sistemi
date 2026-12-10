import { router } from 'expo-router';

/** Geri gidilecek ekran yoksa (ör. web'de doğrudan açılan sayfa) ana sayfaya döner. */
export function geriDon() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
