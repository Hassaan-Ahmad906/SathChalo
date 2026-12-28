import { ActivityIndicator, StyleSheet, View } from 'react-native';
import LocateFixed from 'lucide-react-native/icons/locate-fixed';
import { IconButton } from '@/components/IconButton';
import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/ThemeProvider';
export function MapLocationControl({ busy, notice, onPress }: { busy: boolean; notice: string; onPress: () => void }) {
  const { colors } = useTheme();
  return <View pointerEvents="box-none" style={styles.overlay}>
    <View style={[styles.control, { backgroundColor: colors.surface }]}>{busy ? <ActivityIndicator style={{ width: 48, height: 48 }} accessibilityLabel="Finding your location" color={colors.brand} /> : <IconButton label="My location" icon={LocateFixed} raised onPress={onPress} />}</View>
    {!!notice && <View style={[styles.notice, { backgroundColor: colors.surface }]}><AppText variant="caption" accessibilityRole="alert">{notice}</AppText></View>}
  </View>;
}
const styles = StyleSheet.create({ overlay: { position: 'absolute', top: 12, left: 12, right: 64, alignItems: 'flex-start', gap: 8 }, control: { borderRadius: 16, overflow: 'hidden' }, notice: { padding: 10, borderRadius: 12 } });
