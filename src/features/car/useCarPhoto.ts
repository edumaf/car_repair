// The user's own photo of a car: shown on its garage card and at the top of its page. It stays on the phone (never
// uploaded, never on the share card).
import { Platform } from 'react-native';

import { tr } from '@/core/i18n/i18n';
import type { CarRecord } from '@/db/carsRepository';
import { errorText, showAlert } from '@/design/alert';
import { useUpdateCar } from '@/hooks/useCars';
import { capturePhoto, deletePhotoFile, PhotoPermissionError, type PhotoSource } from '@/media/photos';

/** Asks for a photo (camera or library), or to change or remove the one there is. */
export function useCarPhoto(car: Pick<CarRecord, 'id' | 'photoUri'> | null | undefined): () => void {
  const update = useUpdateCar(car?.id ?? '');
  const set = (uri: string | null) => {
    const old = car?.photoUri;
    update.mutate({ photoUri: uri }, { onSuccess: () => old && deletePhotoFile(old) });
  };
  const take = async (source: PhotoSource) => {
    try {
      const uri = await capturePhoto(source, 'car');
      if (uri) set(uri);
    } catch (e) {
      const permission = e instanceof PhotoPermissionError;
      showAlert(
        permission ? 'Permission needed' : 'Couldn’t add the photo',
        permission ? tr('{message} Turn it on in the iPhone Settings app.', { message: tr(e.message) }) : errorText(e),
      );
    }
  };
  return () => {
    // The browser preview has no camera and no multi-button alerts: straight to the photo library there.
    if (Platform.OS === 'web') return void take('library');
    showAlert('Photo of the car', 'Helps you tell your cars apart. It stays on your phone.', [
      { text: 'Take a photo', onPress: () => take('camera') },
      { text: 'Choose from photos', onPress: () => take('library') },
      ...(car?.photoUri ? [{ text: 'Remove the photo', style: 'destructive' as const, onPress: () => set(null) }] : []),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };
}
