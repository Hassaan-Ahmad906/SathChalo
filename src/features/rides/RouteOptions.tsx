import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import X from 'lucide-react-native/icons/x';
import Check from 'lucide-react-native/icons/check';
import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { routeSummary, type RoadRoute, type RoutingMode } from './roadRouting';
export function RouteOptions({ open, close, routes, selected, onSelect }: { open: boolean; close: () => void; routes: Partial<Record<RoutingMode, RoadRoute>>; selected: RoutingMode; onSelect: (mode: RoutingMode) => void }) {
  const { colors } = useTheme();
  return <Modal visible={open} transparent animationType="slide" onRequestClose={close}><SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
    <Pressable accessibilityRole="button" accessibilityLabel="Dismiss route options" style={StyleSheet.absoluteFill} onPress={close} />
    <View role="dialog" accessibilityLabel="Driver route options" accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.surface }]}>
      <View style={styles.row}><AppText variant="heading" style={{ flex: 1 }}>Choose route</AppText><IconButton label="Close route options" icon={X} onPress={close} /></View>
      {(['fastest', 'shortest'] as const).map(mode => routes[mode] && <Pressable key={mode} accessibilityRole="radio" accessibilityLabel={mode === 'fastest' ? 'Use recommended route' : 'Use alternative route'} accessibilityState={{ checked: selected === mode }} onPress={() => { onSelect(mode); close(); }} style={[styles.option, { backgroundColor: selected === mode ? colors.tint : colors.surface, borderColor: selected === mode ? colors.brand : colors.line }]}>
        <View style={{ flex: 1, gap: 4 }}><AppText variant="label">{mode === 'fastest' ? 'Recommended route' : 'Alternative route'}</AppText><AppText tone="muted">{routeSummary(routes[mode]!)}</AppText></View>{selected === mode && <Check size={22} color={colors.brand} aria-hidden />}
      </Pressable>)}
      <AppText variant="caption" tone="muted">Your agreed meeting points stay the same.</AppText>
      <AppText variant="caption" tone="muted">Use route controls only when safely parked.</AppText>
    </View>
  </SafeAreaView></Modal>;
}
const styles = StyleSheet.create({ overlay: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 12, backgroundColor: '#00000088' }, sheet: { width: '100%', maxWidth: 440, alignSelf: 'center', padding: 16, borderRadius: 24, gap: 12 }, row: { flexDirection: 'row', alignItems: 'center' }, option: { minHeight: 72, borderWidth: 1, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 } });
