import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { type AppearanceChoice, useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';

const choices: { value: AppearanceChoice; label: string; detail: string }[] = [
  { value: 'system', label: 'Use device setting', detail: 'Match your device appearance' },
  { value: 'light', label: 'Light', detail: 'Bright surfaces and teal accents' },
  { value: 'dark', label: 'Dark', detail: 'Softer surfaces for low light' },
];

export function AppearanceControl() {
  const [open, setOpen] = useState(false);
  const { colors, choice, setChoice, saveError } = useTheme();
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Appearance" onPress={() => setOpen(true)} style={styles.trigger}>
        <AppText variant="label" tone="brandDark">Theme</AppText>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close appearance settings" onPress={() => setOpen(false)} style={StyleSheet.absoluteFill} />
          <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <AppText variant="heading">Appearance</AppText>
            <AppText tone="muted">Choose what feels comfortable.</AppText>
            <View accessibilityRole="radiogroup" style={styles.options}>
              {choices.map((item) => (
                <Pressable key={item.value} accessibilityRole="radio" accessibilityLabel={item.label} accessibilityState={{ checked: choice === item.value }} aria-checked={choice === item.value} onPress={() => setChoice(item.value)} style={[styles.option, { borderColor: choice === item.value ? colors.brand : colors.line, backgroundColor: choice === item.value ? colors.tint : colors.canvas }]}>
                  <AppText variant="label">{item.label}</AppText>
                  <AppText variant="caption" tone="muted">{item.detail}</AppText>
                </Pressable>
              ))}
            </View>
            {saveError && <AppText accessibilityRole="alert" tone="red">This appearance could not be saved for your next visit.</AppText>}
            <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.trigger}><AppText variant="label" tone="brandDark">Done</AppText></Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { minHeight: 48, minWidth: 64, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#00000088', padding: spacing.page },
  sheet: { width: '100%', maxWidth: 393, padding: spacing.page, borderWidth: 1, borderRadius: radii.card, gap: spacing.lg },
  options: { gap: spacing.md },
  option: { minHeight: 72, padding: spacing.lg, borderWidth: 1, borderRadius: radii.control, gap: spacing.xs },
});
