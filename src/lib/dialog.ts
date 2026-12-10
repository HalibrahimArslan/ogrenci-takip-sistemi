import { Alert, Platform } from 'react-native';

/** Evet/Hayır sorusu. Web'de tarayıcının confirm penceresi kullanılır. */
export function sor(baslik: string, mesaj: string, evet = 'Devam', hayir = 'Vazgeç'): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${baslik}\n\n${mesaj}`));
  return new Promise((resolve) =>
    Alert.alert(
      baslik,
      mesaj,
      [
        { text: hayir, style: 'cancel', onPress: () => resolve(false) },
        { text: evet, onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}

export function bildir(baslik: string, mesaj?: string) {
  if (Platform.OS === 'web') window.alert(mesaj ? `${baslik}\n\n${mesaj}` : baslik);
  else Alert.alert(baslik, mesaj);
}
