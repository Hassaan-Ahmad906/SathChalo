import { StyleSheet, View } from 'react-native';

import InfoIcon from '../../assets/figma/info.svg';
import { AppText } from '@/components/AppText';
import { colors, radii, spacing } from '@/theme/tokens';

export function InfoBanner({ title, children }: { title: string; children: string }) {
  return (
    <View style={styles.banner}>
      <View style={styles.icon}><InfoIcon /></View>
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
