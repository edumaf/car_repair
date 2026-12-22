// One of the user's photos, full screen: pinch to zoom, remove, close. (The small photos in a check used to do
// nothing when tapped; removing one was a hidden long press.)
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { tr } from '@/core/i18n/i18n';
import { showAlert } from '@/design/alert';
import { AppText } from '@/design/components/AppText';
import { minTouch, space, themes } from '@/design/tokens';

export function PhotoViewer({ uri, onClose, onRemove }: { uri: string | null; onClose: () => void; onRemove: () => void }) {
  const { width, height } = useWindowDimensions();
  const [broken, setBroken] = useState<string | null>(null);
  const t = themes.dark; // photos are looked at on the night color in both themes
  const confirmRemove = () =>
    showAlert('Remove this photo?', 'It will be deleted from this phone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: onRemove },
    ]);
  return (
    <Modal visible={!!uri} animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <SafeAreaProvider>
        <View style={[styles.fill, { backgroundColor: t.night }]}>
          {uri && uri === broken ? (
            <View style={[styles.fill, styles.center, { padding: space.xl }]}>
              <AppText tone="onNight" align="center">
                This photo can’t be opened. Remove it and take it again.
              </AppText>
            </View>
          ) : uri ? (
            <ScrollView
              style={styles.fill}
              contentContainerStyle={styles.center}
              maximumZoomScale={4}
              minimumZoomScale={1}
              centerContent
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}>
              <Image
                source={{ uri }}
                onError={() => setBroken(uri)}
                style={{ width, height: height * 0.8 }}
                contentFit="contain"
                accessible
                accessibilityRole="image"
                accessibilityLabel={tr('Your photo')}
              />
            </ScrollView>
          ) : null}
          <SafeAreaView style={styles.bar} edges={['top', 'left', 'right']} pointerEvents="box-none">
            <Pressable accessibilityRole="button" onPress={confirmRemove} hitSlop={8} style={styles.button}>
              <Ionicons name="trash-outline" size={20} color={t.onNight} />
              <AppText variant="label" tone="onNight">
                Remove
              </AppText>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Close')} onPress={onClose} hitSlop={8} style={styles.button}>
              <Ionicons name="close" size={26} color={t.onNight} />
            </Pressable>
          </SafeAreaView>
        </View>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
  },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, minWidth: minTouch, minHeight: minTouch },
});
