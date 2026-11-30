import { useId } from 'react';
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors, radii, spacing, typography } from '@/theme/tokens';

type FieldProps = TextInputProps & { label: string; error?: string };

export function Field({ label, error, style, ...props }: FieldProps) {
  const id = useId();

  return (
    <View style={styles.field}>
      <AppText nativeID={`${id}-label`} variant="caption" tone="muted">{label}</AppText>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={[styles.input, error && styles.invalid, style]}
      />
      {error && <AppText accessibilityLiveRegion="polite" variant="caption" tone="red">{error}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  input: { ...typography.body, minHeight: 52, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, color: colors.ink, borderWidth: 1, borderColor: colors.line, borderRadius: radii.control, backgroundColor: colors.surface },
  invalid: { borderColor: colors.red },
});
