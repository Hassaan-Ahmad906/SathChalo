import { Pressable, StyleSheet } from 'react-native';
import { type LucideIcon } from 'lucide-react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { elevation } from '@/theme/elevation';

type Props = { icon: LucideIcon; label: string; onPress: () => void; disabled?: boolean; raised?: boolean };

export function IconButton({ icon: Icon, label, onPress, disabled, raised = false }: Props) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, raised && elevation.control, raised && { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}>
    <Icon size={22} strokeWidth={1.8} color={colors.ink} aria-hidden />
  </Pressable>;
}

const styles = StyleSheet.create({ button: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', flexShrink: 0 } });
