import { Image, Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import X from 'lucide-react-native/icons/x';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { evidenceLabels, type EvidenceKind, type EvidencePhoto } from './evidenceTypes';

export function PhotoSourceDialog<Kind extends string = EvidenceKind>({ kind, label, onClose, onChoose }: { kind: Kind | null; label?: string; onClose: () => void; onChoose: (source: 'camera' | 'library') => void }) {
  const { colors } = useTheme();
  return <Modal visible={kind !== null} transparent animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}><View role="dialog" accessibilityLabel="Add verification photo" accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.surface }]}>
      <View style={styles.row}><AppText variant="heading" style={styles.flex}>{label ?? (kind ? evidenceLabels[kind as EvidenceKind] : 'Verification photo')}</AppText><IconButton label="Close photo options" icon={X} onPress={onClose} /></View>
      <Button label="Take photo" onPress={() => onChoose('camera')} />
      <Button label="Choose photo" kind="secondary" onPress={() => onChoose('library')} />
    </View></SafeAreaView>
  </Modal>;
}
export function PhotoPreviewDialog<Kind extends string = EvidenceKind>({ kind, label, photo, onClose, onReplace }: { kind: Kind | null; label?: string; photo?: EvidencePhoto; onClose: () => void; onReplace: () => void }) {
  const { colors } = useTheme();
  return <Modal visible={!!kind && !!photo} animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={[styles.preview, { backgroundColor: colors.canvas }]}>
      <View style={styles.row}><AppText variant="heading" style={styles.flex}>{label ?? (kind ? evidenceLabels[kind as EvidenceKind] : 'Private photo')}</AppText><IconButton label="Close private preview" icon={X} onPress={onClose} /></View>
      {photo && <Image source={{ uri: photo.uri }} resizeMode="contain" accessibilityLabel="Full private document photo" style={styles.image} />}
      <AppText tone="muted">Check that every corner and all text are visible and readable.</AppText>
      <Button label="Replace photo" kind="secondary" onPress={onReplace} />
    </SafeAreaView>
  </Modal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#00000066' },
  sheet: { width: '100%', maxWidth: 393, alignSelf: 'center', padding: 24, gap: 16, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 }, flex: { flex: 1 },
  preview: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center', padding: 24, gap: 16 }, image: { flex: 1, width: '100%' },
});
