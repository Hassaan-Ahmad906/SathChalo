import { Pressable, StyleSheet, View } from 'react-native';
import Lock from '../../../assets/figma/lock.svg';
import ChevronRight from '../../../assets/figma/chevron-right.svg';
import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation } from '@/theme/elevation';

export function RecoveryCard({ disabled, onPress }: { disabled: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel="Need account recovery?" disabled={disabled} accessibilityState={{ disabled }}
    onPress={onPress} style={({ pressed }) => [styles.card, elevation.card, { backgroundColor: colors.surface, opacity: pressed || disabled ? 0.65 : 1 }]}>
    <View style={styles.icon}><Lock color={colors.brand} aria-hidden /></View>
    <View style={styles.copy}><AppText variant="label">Need account recovery?</AppText><AppText tone="muted">Contact the authorized system administrator.</AppText></View>
    <View style={styles.icon}><ChevronRight color={colors.brand} aria-hidden /></View>
  </Pressable>;
}
const styles = StyleSheet.create({ card: { minHeight: 92, padding: 16, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }, icon: { width: 24, height: 48, alignItems: 'center', justifyContent: 'center' }, copy: { flex: 1, minWidth: 0, gap: 4 } });
