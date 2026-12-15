import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Check from 'lucide-react-native/icons/check';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Moon from 'lucide-react-native/icons/moon';
import Sun from 'lucide-react-native/icons/sun';
import X from 'lucide-react-native/icons/x';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './AppText';
import { type AppearanceChoice, useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';
import { IconButton } from './IconButton';

const choices = [
  { value: 'system' as AppearanceChoice, label: 'System', icon: Smartphone },
  { value: 'light' as AppearanceChoice, label: 'Light', icon: Sun },
  { value: 'dark' as AppearanceChoice, label: 'Dark', icon: Moon },
];

export function AppearanceControl() {
  const [open, setOpen] = useState(false);
  const { colors, choice, setChoice, saveError } = useTheme();
  const insets = useSafeAreaInsets();
  const activeIcon = choices.find((item) => item.value === choice)?.icon ?? Smartphone;
  return (
    <>
      <IconButton label="Appearance" icon={activeIcon} raised onPress={() => setOpen(true)} />
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close appearance settings" onPress={() => setOpen(false)} style={StyleSheet.absoluteFill} />
          <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.line, paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.heading}><AppText variant="heading" style={styles.flex}>Appearance</AppText><IconButton label="Done" icon={X} onPress={() => setOpen(false)} /></View>
            <View accessibilityRole="radiogroup" style={styles.options}>
              {choices.map(({ icon: Icon, ...item }) => (
                <Pressable key={item.value} accessibilityRole="radio" accessibilityLabel={item.label} accessibilityState={{ checked: choice === item.value }} aria-checked={choice === item.value} onPress={() => { setChoice(item.value); setOpen(false); }} style={[styles.option, { borderColor: choice === item.value ? colors.brand : colors.line, backgroundColor: choice === item.value ? colors.tint : colors.surface }]}>
                  <Icon size={24} strokeWidth={1.8} color={colors.ink} aria-hidden />
                  <AppText variant="label" style={styles.flex}>{item.label}</AppText>
                  {choice === item.value && <Check size={22} color={colors.brandDark} aria-hidden />}
                </Pressable>
              ))}
            </View>
            {saveError && <AppText accessibilityRole="alert" tone="red">This appearance could not be saved for your next visit.</AppText>}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: '#00000088' },
  sheet: { width: '100%', maxWidth: 440, padding: spacing.page, borderWidth: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28, gap: spacing.lg },
  heading: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  options: { gap: spacing.md },
  option: { minHeight: 56, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radii.control, gap: spacing.lg },
});
