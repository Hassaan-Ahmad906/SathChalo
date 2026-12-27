import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { FormCard } from '@/components/FormCard';
import { useTheme } from '@/theme/ThemeProvider';
import type { MemberProfile } from '@/features/staff/workspaceRepository';
const when = (v: string) => new Date(v).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' });
export function MemberInsights({ profile }: { profile: MemberProfile }) {
  const { colors } = useTheme();
  return <View style={{ gap: 20 }}>
      <FormCard><AppText variant="heading">Ratings</AppText><AppText variant="title">{profile.ratingAverage?.toFixed(1) ?? '—'} <AppText tone="muted">/ 5</AppText></AppText><AppText tone="muted">{profile.ratingCount} completed-trip ratings</AppText>{profile.histogram.map(h => <View key={h.score} style={styles.barRow}><AppText style={{ width: 34 }}>{h.score} ★</AppText><View accessibilityRole="progressbar" accessibilityLabel={`${h.score} stars`} accessibilityValue={{ min: 0, max: Math.max(1, profile.ratingCount), now: h.count }} style={[styles.bar, { backgroundColor: colors.tint }]}><View style={{ height: 8, width: `${profile.ratingCount ? h.count / profile.ratingCount * 100 : 0}%`, borderRadius: 4, backgroundColor: colors.brand }} /></View><AppText tone="muted" style={{ minWidth: 24, textAlign: 'right' }}>{h.count}</AppText></View>)}</FormCard>
      <View style={styles.metrics}>{[['Completed as driver', profile.completedRides], ['Cancelled rides', profile.cancelledRides], ['Completed as passenger', profile.completedBookings]].map(([label, value]) => <View key={label} style={styles.metric}><FormCard><AppText variant="heading">{value}</AppText><AppText>{label}</AppText></FormCard></View>)}</View>
      {profile.vehicles.length > 0 && <AppText variant="heading">Vehicles</AppText>}{profile.vehicles.map(v => <FormCard key={v.id}><AppText variant="label">{v.model} · {v.color}</AppText><AppText tone="muted">{v.type} · {v.status}</AppText></FormCard>)}
      {profile.reviews.length > 0 && <AppText variant="heading">Recent feedback</AppText>}{profile.reviews.map((r, i) => <FormCard key={i}><AppText variant="label">{r.score} / 5 · {when(r.createdAt)}</AppText>{r.comment && <AppText>{r.comment}</AppText>}</FormCard>)}
  </View>;
}
const styles = StyleSheet.create({ metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, metric: { flexGrow: 1, flexBasis: '44%', minWidth: 128 }, barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 }, bar: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' } });
