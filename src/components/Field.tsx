import { useId, useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import LockKeyhole from 'lucide-react-native/icons/lock-keyhole';
import Mail from 'lucide-react-native/icons/mail';
import { IconButton } from './IconButton';

import { AppText } from '@/components/AppText';
import { radii, spacing, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

type FieldProps = TextInputProps & { label: string; compactText?: boolean; error?: string; surface?: boolean; leadingIcon?: boolean; trailing?: ReactNode };

export function Field({ label, error, surface = false, compactText = false, leadingIcon = true, trailing, style, secureTextEntry, onFocus, onBlur, ...props }: FieldProps) {
  const id = useId();
  const { colors: palette } = useTheme();
  const [revealed, setRevealed] = useState(false);
  const [focused, setFocused] = useState(false);
  const LeadingIcon = !leadingIcon ? null : secureTextEntry ? LockKeyhole : props.keyboardType === 'email-address' ? Mail : null;

  return (
    <View style={styles.field}>
      <AppText nativeID={`${id}-label`} variant="label">{label}</AppText>
      <View style={[styles.control, { backgroundColor: surface ? palette.surface : palette.canvas, borderColor: error ? palette.red : focused ? palette.brand : palette.line }]}>
      {LeadingIcon && <View style={styles.leading}><LeadingIcon size={20} strokeWidth={1.8} color={palette.muted} aria-hidden /></View>}
      <TextInput
        {...props}
        accessibilityLabel={label}
        secureTextEntry={!!secureTextEntry && !revealed}
        onFocus={(event) => { setFocused(true); onFocus?.(event); }}
        onBlur={(event) => { setFocused(false); onBlur?.(event); }}
        placeholderTextColor={palette.muted}
        style={[styles.input, compactText && styles.compactInput, { color: palette.ink }, style]}
      />
      {trailing}
      {secureTextEntry && <IconButton icon={revealed ? EyeOff : Eye} label={`${revealed ? 'Hide' : 'Show'} ${label.toLowerCase()}`} onPress={() => setRevealed((value) => !value)} disabled={props.editable === false} />}
      </View>
      {error && <AppText accessibilityLiveRegion="polite" tone="red">{error}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  control: { minHeight: 52, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radii.control, paddingHorizontal: 4 },
  leading: { width: 36, height: 48, alignItems: 'center', justifyContent: 'center' },
  compactInput: { fontSize: 14, lineHeight: 20 },
  input: { ...typography.body, fontSize: 16, lineHeight: 24, minHeight: 50, paddingHorizontal: 4, paddingVertical: spacing.md, flex: 1, minWidth: 0, outlineWidth: 0 },
});
