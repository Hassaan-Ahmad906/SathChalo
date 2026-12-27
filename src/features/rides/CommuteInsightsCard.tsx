import { StyleSheet, View } from 'react-native';
import Sparkles from 'lucide-react-native/icons/sparkles';
import { AppText } from '@/components/AppText';
import { MotionView } from '@/components/MotionView';
import { useTheme } from '@/theme/ThemeProvider';
import { commuteSummary } from './commuteInsights';
import { displayPKR, type MatchedRide } from './rideRepository';

export function CommuteInsights({ rides }: { rides: MatchedRide[] }) {
  const { colors } = useTheme(), summary = commuteSummary(rides);
  if (!summary.count) return null;
  return <MotionView style={[styles.card, { backgroundColor: colors.tint, borderColor: colors.line }]}>
    <View style={styles.row}><Sparkles size={20} color={colors.brandDark} aria-hidden /><AppText variant="label" tone="brandDark">Commute insights</AppText></View>
    <View style={styles.row}><View style={styles.stat}><AppText variant="heading">{summary.count}</AppText><AppText variant="caption" tone="muted">{summary.count === 1 ? 'ride shown' : 'rides shown'}</AppText></View>
      <View style={[styles.stat, styles.divider, { borderColor: colors.line }]}><AppText variant="heading">{displayPKR(summary.lowest!)}</AppText><AppText variant="caption" tone="muted">Lowest shown contribution</AppText></View></View>
  </MotionView>;
}
const styles = StyleSheet.create({ card: { gap: 12, padding: 16, borderWidth: 1, borderRadius: 20 }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, stat: { flex: 1, minWidth: 0, gap: 2 }, divider: { flex: 1.7, borderLeftWidth: 1, paddingLeft: 16 } });
