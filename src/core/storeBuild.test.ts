// What only shows in a store build: Expo Go has its own permission texts, so a missing one never fails on the owner's phone.
import { readFileSync } from 'node:fs';

const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const { expo } = json('app.json');
const optionsOf = (plugin: string) => expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === plugin)?.[1] ?? {};

it('may save the share card: iOS closes the app on "Save Image" without this text', () => {
  expect(expo.ios.infoPlist.NSPhotoLibraryAddUsageDescription).toMatch(/share card/);
});

it('asks for nothing it doesn’t use: no Face ID, no microphone', () => {
  expect(optionsOf('expo-secure-store').faceIDPermission).toBe(false);
  expect(optionsOf('expo-camera').microphonePermission).toBe(false);
  expect(optionsOf('expo-image-picker').microphonePermission).toBe(false);
  expect(expo.android.blockedPermissions).toContain('android.permission.RECORD_AUDIO');
  // The photo picker needs no permission (src/media/photos.ts).
  expect(readFileSync('src/media/photos.ts', 'utf8')).not.toMatch(/requestMediaLibraryPermissions/);
});

it('asks in the phone’s language, with the same text everywhere', () => {
  const [en, ro] = ['en', 'ro'].map((lang) => json(expo.locales[lang]).ios);
  expect(Object.keys(ro)).toEqual(Object.keys(en));
  expect(en).toEqual({
    NSCameraUsageDescription: optionsOf('expo-camera').cameraPermission,
    NSPhotoLibraryUsageDescription: optionsOf('expo-image-picker').photosPermission,
    NSPhotoLibraryAddUsageDescription: expo.ios.infoPlist.NSPhotoLibraryAddUsageDescription,
  });
  // One name in all of them: the app's.
  for (const text of [...Object.values(en), ...Object.values(ro)] as string[]) expect(text.startsWith(expo.name)).toBe(true);
});
