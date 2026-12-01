import { useId } from 'react';
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

type FieldProps = TextInputProps & { label: string; error?: string };

export function Field({ label, error, style, ...props }: FieldProps) {
  const id = useId();
  const { colors: palette } = useTheme();

  return (
    <View style={styles.field}>
      <AppText nativeID={`${id}-label`} variant="label">{label}</AppText>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={palette.muted}
        style={[styles.input, { color: palette.ink, backgroundColor: palette.surface, borderColor: error ? palette.red : palette.line }, style]}
      />
      {error && <AppText accessibilityLiveRegion="polite" variant="caption" tone="red">{error}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  input: { ...typography.body, fontSize: 16, lineHeight: 24, minHeight: 52, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, color: colors.ink, borderWidth: 1, borderColor: colors.line, borderRadius: radii.control, backgroundColor: colors.surface },
  invalid: { borderColor: colors.red },
});
