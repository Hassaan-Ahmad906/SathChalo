import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors, radii, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation } from '@/theme/elevation';

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
};

export function Button({ label, onPress, kind = 'primary', disabled = false }: ButtonProps) {
  const { colors: palette } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[kind],
        kind === 'primary' && !disabled && elevation.control,
        disabled && styles.disabled,
        { backgroundColor: disabled ? palette.line : kind === 'primary' ? palette.brand : kind === 'secondary' ? palette.tint : 'transparent' },
        pressed && !disabled && styles.pressed,
      ]}
    >
      <AppText
        variant="label"
        tone={disabled ? 'muted' : kind === 'primary' ? 'onBrand' : 'brandDark'}
        style={styles.label}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radii.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  primary: { backgroundColor: colors.brand },
  secondary: { backgroundColor: colors.tint },
  ghost: { backgroundColor: colors.surface },
  disabled: { backgroundColor: colors.line },
  pressed: { opacity: 0.8, transform: [{ scale: 0.985 }] },
  label: { textAlign: 'center' },
});
