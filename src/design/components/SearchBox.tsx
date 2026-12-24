import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, TextInput, View } from 'react-native';

import { tr, type Vars } from '@/core/i18n/i18n';

import { minTouch, radius, space, useTheme } from '../tokens';
import { type } from '../typography';

export function SearchBox({
  value,
  onChange,
  placeholder,
  vars,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  vars?: Vars;
}) {
  const t = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: t.surface, borderColor: t.fieldBorder }]}>
      <Ionicons name="search" size={18} color={t.muted} />
      <TextInput
        returnKeyType="search"
        submitBehavior="blurAndSubmit"
        clearButtonMode="while-editing"
        value={value}
        onChangeText={onChange}
        placeholder={tr(placeholder, vars)}
        placeholderTextColor={t.faint}
        autoCorrect={false}
        accessibilityLabel={tr(placeholder, vars)}
        style={[type.body, { flex: 1, minHeight: minTouch, color: t.ink, paddingVertical: space.sm }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: minTouch,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.md,
  },
});
