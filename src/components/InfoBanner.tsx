import { StyleSheet, View } from 'react-native';

import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { AppText } from '@/components/AppText';
import { colors, radii, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export function InfoBanner({ title, children, detail }: { title: string; children: string; detail?: string }) {
  const { colors: palette } = useTheme();
  return (
    <View style={[styles.banner, { backgroundColor: palette.tint }]}>
      <View style={styles.icon}><ShieldCheck size={24} strokeWidth={1.8} color={palette.brandDark} aria-hidden /></View>
      <View style={styles.copy}>
        <AppText variant="label" tone="brandDark">{title}</AppText>
        <AppText tone="brandDark">{children}</AppText>
        {detail && <AppText tone="brandDark" style={styles.detail}>{detail}</AppText>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { backgroundColor: colors.tint, borderRadius: radii.control, padding: spacing.lg, flexDirection: 'row', gap: spacing.md },
  icon: { width: 24, height: 24, flexShrink: 0, justifyContent: 'center', alignItems: 'center' },
  copy: { flex: 1, minWidth: 0, gap: spacing.xs },
  detail: { marginTop: spacing.sm },
});
