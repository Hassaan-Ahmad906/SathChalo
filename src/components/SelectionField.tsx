import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import X from 'lucide-react-native/icons/x';
import { AppText } from './AppText';
import { Field } from './Field';
import { IconButton } from './IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';

import { matchesSelection, type SearchOption } from './selectionSearch';
type Option = SearchOption;
export function SelectionField({ label, options, value, onChange, disabled, error }: {
  label: string; options: Option[]; value: string; onChange: (id: string) => void; disabled?: boolean; error?: string;
}) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState('');
  const { colors } = useTheme();
  const selected = options.find((item) => item.id === value);
  const visible = options.filter((item) => matchesSelection(item, query));
  const close = () => { setOpen(false); setQuery(''); };
  return <View style={styles.field}>
    <AppText variant="label">{label}</AppText>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${selected?.label ?? (value ? 'Unavailable' : 'Choose')}`} accessibilityState={{ disabled, expanded: open }} disabled={disabled}
      onPress={() => setOpen(true)} style={[styles.control, { backgroundColor: colors.surface, borderColor: error ? colors.red : colors.line, opacity: disabled ? 0.6 : 1 }]}>
      <AppText tone={selected ? 'ink' : 'muted'} style={styles.value}>{selected?.label ?? (value ? 'Unavailable' : `Choose ${label.toLowerCase()}`)}</AppText>
      <View style={styles.icon}><ChevronDown size={20} color={colors.muted} aria-hidden /></View>
    </Pressable>
    {error && <AppText accessibilityLiveRegion="polite" tone="red">{error}</AppText>}
    <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
        <View role="dialog" accessibilityLabel={`Choose ${label.toLowerCase()}`} accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <View style={styles.header}><AppText variant="heading" style={styles.value}>Choose {label.toLowerCase()}</AppText><IconButton label="Close selection" icon={X} onPress={close} /></View>
          <Field label={`Search ${label.toLowerCase()}`} value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} />
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {visible.map((option) => <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked: option.id === value }} aria-checked={option.id === value} accessibilityLabel={option.label}
              onPress={() => { onChange(option.id); close(); }} style={({ pressed }) => [styles.option, { backgroundColor: option.id === value || pressed ? colors.tint : colors.surface }]}>
              <AppText style={styles.value}>{option.label}</AppText><View style={styles.icon}>{option.id === value && <Check size={20} color={colors.brand} aria-hidden />}</View>
            </Pressable>)}
            {!visible.length && <AppText tone="muted" style={styles.empty}>No matching options.</AppText>}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  </View>;
}
const styles = StyleSheet.create({
  field: { gap: spacing.xs }, control: { minHeight: 50, borderWidth: 1, borderRadius: radii.control, paddingLeft: spacing.sm, paddingRight: spacing.xs, flexDirection: 'row', alignItems: 'center' },
  value: { flex: 1 }, icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#00000066' },
  sheet: { width: '100%', maxWidth: 393, alignSelf: 'center', maxHeight: '85%', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.page, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  option: { minHeight: 48, paddingLeft: spacing.md, borderRadius: radii.control, flexDirection: 'row', alignItems: 'center' }, empty: { paddingVertical: spacing.page },
});
