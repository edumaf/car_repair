import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { space, useTheme } from '../tokens';
import { AppText } from './AppText';
import { Button } from './Button';
import { tr } from '@/core/i18n/i18n';

export function LoadingState({ label }: { label: string }) {
  const t = useTheme();
  return (
    <View style={styles.center} accessible accessibilityLabel={label ? tr(label) : undefined} accessibilityRole="progressbar">
      <ActivityIndicator color={t.brand} size="large" />
      <AppText tone="muted" align="center">
        {label}
      </AppText>
    </View>
  );
}

type IconName = ComponentProps<typeof Ionicons>['name'];

export function ErrorState({
  title,
  message,
  icon,
  onRetry,
  action,
}: {
  title: string;
  message: string;
  icon?: IconName;
  onRetry?: () => void;
  /** Where to go when trying again makes no sense ("Go to the garage"). */
  action?: { label: string; icon: IconName; onPress: () => void };
}) {
  const t = useTheme();
  return (
    <View style={styles.center}>
      {/* A connection problem can be tried again; anything else ("Car not found") isn't about the network. */}
      <Ionicons name={icon ?? (onRetry ? 'cloud-offline-outline' : 'help-circle-outline')} size={40} color={t.muted} />
      <AppText variant="title" align="center" accessibilityRole="header">
        {title}
      </AppText>
      <AppText tone="muted" align="center">
        {message}
      </AppText>
      {onRetry ? (
        <View style={styles.retry}>
          <Button label="Try again" kind="secondary" icon="refresh" onPress={onRetry} />
        </View>
      ) : null}
      {action ? (
        <View style={styles.retry}>
          <Button label={action.label} kind="secondary" icon={action.icon} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xxl },
  retry: { alignSelf: 'stretch', marginTop: space.sm },
});
