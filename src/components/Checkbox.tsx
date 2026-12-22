import { Pressable, StyleSheet, View } from 'react-native';
import Check from 'lucide-react-native/icons/check';
import { AppText } from './AppText';
import { useTheme } from '@/theme/ThemeProvider';

export function Checkbox({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked, disabled }} aria-checked={checked} disabled={disabled} onPress={() => onChange(!checked)} style={styles.row}>
    <View style={styles.target}><View style={[styles.box, { borderColor: colors.brand, backgroundColor: checked ? colors.brand : colors.surface }]}>{checked && <Check size={18} color={colors.onBrand} aria-hidden />}</View></View>
    <AppText style={styles.label}>{label}</AppText>
  </Pressable>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 48 }, target: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }, box: { width: 24, height: 24, borderWidth: 1.5, borderRadius: 6, alignItems: 'center', justifyContent: 'center' }, label: { flex: 1, paddingTop: 12, paddingBottom: 12 } });
