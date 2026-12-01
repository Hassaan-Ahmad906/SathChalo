import { StyleSheet, View } from 'react-native';

import InfoIcon from '../../assets/figma/info.svg';
import { AppText } from '@/components/AppText';
import { colors, radii, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export function InfoBanner({ title, children }: { title: string; children: string }) {
  const { colors: palette } = useTheme();
  return (
    <View style={[styles.banner, { backgroundColor: palette.tint }]}>
      <View style={[styles.icon, { backgroundColor: palette.iconCanvas, borderRadius: 12 }]}><InfoIcon /></View>
      <View style={styles.copy}>
        <AppText variant="label" tone="brandDark">{title}</AppText>
        <AppText tone="brandDark">{children}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { backgroundColor: colors.tint, borderRadius: radii.control, padding: spacing.lg, flexDirection: 'row', gap: spacing.md },
  icon: { width: 24, height: 24, flexShrink: 0 },
  copy: { flex: 1, maxWidth: 265, gap: spacing.xs },
});
