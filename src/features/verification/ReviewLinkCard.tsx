import { Pressable, StyleSheet, View } from 'react-native';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import UserRound from 'lucide-react-native/icons/user-round';
import Upload from 'lucide-react-native/icons/upload';
import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation } from '@/theme/elevation';

export function ReviewLinkCard({ label, title, detail, kind, onPress, disabled }: {
  label: string; title: string; detail: string; kind: 'identity' | 'evidence'; onPress: () => void; disabled: boolean;
}) {
  const { colors } = useTheme();
  const Icon = kind === 'identity' ? UserRound : Upload;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.card, elevation.card, { backgroundColor: colors.surface, borderColor: colors.line, opacity: pressed || disabled ? 0.65 : 1 }]}>
    <View style={styles.icon}><Icon size={24} color={colors.brand} aria-hidden /></View>
    <View style={styles.copy}><AppText variant="label">{title}</AppText><AppText tone="muted">{detail}</AppText></View>
    <View style={styles.chevron}><ChevronRight size={22} color={colors.brand} aria-hidden /></View>
  </Pressable>;
}
const styles = StyleSheet.create({ card: { borderWidth: 1, borderRadius: 20, minHeight: 96, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }, icon: { width: 24, height: 48, alignItems: 'center', justifyContent: 'center' }, copy: { flex: 1, minWidth: 0, gap: 4 }, chevron: { width: 24, height: 48, alignItems: 'center', justifyContent: 'center' } });
