import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { useTheme } from '@/theme/ThemeProvider';

export type Progress = { label: string; current: number; total: number };
export function StepProgress({ label, current, total }: Progress) {
  const { colors } = useTheme();
  return <View style={styles.stack}>
    <View style={styles.heading}><AppText tone="brandDark" style={styles.label}>{label}</AppText><AppText tone="muted" style={styles.count}>Step {current} of {total}</AppText></View>
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 1, max: total, now: current }} aria-valuemin={1} aria-valuemax={total} aria-valuenow={current} style={styles.track}>
      {Array.from({ length: total }, (_, i) => <View key={i} style={[styles.segment, { backgroundColor: i < current ? colors.brand : colors.line }]} />)}
    </View>
  </View>;
}
const styles = StyleSheet.create({
  stack: { gap: 10, paddingTop: 8 }, heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  label: { flex: 1, fontSize: 14, lineHeight: 20 }, count: { fontSize: 13, lineHeight: 20 },
  track: { flexDirection: 'row', gap: 6 }, segment: { flex: 1, height: 3, borderRadius: 2 },
});
