import { type ReactNode, useEffect } from 'react';
import { AppState, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import X from 'lucide-react-native/icons/x';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { MotionView } from './MotionView';
import { useTheme } from '@/theme/ThemeProvider';
export function DetailSheet({ open, title, close, children }: { open: boolean; title: string; close: () => void; children: ReactNode }) {
  const { colors } = useTheme();
  useEffect(() => { const sub = AppState.addEventListener('change', state => { if (state !== 'active') close(); }); return () => sub.remove(); }, [close]);
  return <Modal visible={open} transparent animationType="none" onRequestClose={close}>
    <View style={styles.overlay}><Pressable accessibilityRole="button" accessibilityLabel="Dismiss details" style={StyleSheet.absoluteFill} onPress={close} />
      <MotionView style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <SafeAreaView edges={['bottom']} accessibilityViewIsModal onAccessibilityEscape={close} style={{ maxHeight: '100%' }}>
          <View style={styles.header}><AppText accessibilityRole="header" variant="heading" style={styles.fill}>{title}</AppText><IconButton icon={X} label="Close details" onPress={close} /></View>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>{children}</ScrollView>
        </SafeAreaView>
      </MotionView>
    </View>
  </Modal>;
}
const styles = StyleSheet.create({ overlay: { flex: 1, backgroundColor: '#00000088', justifyContent: 'flex-end' }, sheet: { maxHeight: '85%', width: '100%', maxWidth: 560, alignSelf: 'center', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, overflow: 'hidden' }, header: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }, fill: { flex: 1, minWidth: 0 }, content: { padding: 20, paddingTop: 8, gap: 16 } });
