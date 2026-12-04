import { Image, Pressable, StyleSheet, View } from 'react-native';
import Upload from 'lucide-react-native/icons/upload';
import Eye from 'lucide-react-native/icons/eye';
import X from 'lucide-react-native/icons/x';
import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { evidenceLabels, type EvidenceKind, type EvidencePhoto } from './evidenceTypes';

export function EvidenceTile<Kind extends string = EvidenceKind>({ kind, label, photo, onAdd, onPreview, onRemove, disabled }: {
  kind: Kind; label?: string; photo?: EvidencePhoto; onAdd: (kind: Kind) => void; onPreview: (kind: Kind) => void; onRemove: (kind: Kind) => void; disabled: boolean;
}) {
  const { colors } = useTheme();
  const title = label ?? evidenceLabels[kind as EvidenceKind];
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${photo ? 'View' : 'Add'} ${title}`} accessibilityState={{ disabled }} disabled={disabled}
      onPress={() => photo ? onPreview(kind) : onAdd(kind)} style={({ pressed }) => [styles.action, { opacity: pressed || disabled ? 0.65 : 1 }]}>
      {photo ? <Image source={{ uri: photo.uri }} resizeMode="contain" accessibilityLabel={`${title} private preview`} style={[styles.thumbnail, { backgroundColor: colors.canvas }]} />
        : <View style={styles.icon}><Upload size={24} color={colors.brand} aria-hidden /></View>}
      <View style={styles.copy}><AppText variant="label">{title}</AppText><AppText tone="muted">{photo ? `${Math.ceil(photo.size / 1000)} KB · Ready` : 'Add a clear photo'}</AppText></View>
      {photo && <View style={styles.icon}><Eye size={22} color={colors.brand} aria-hidden /></View>}
    </Pressable>
    {photo && <IconButton label={`Remove ${title}`} icon={X} onPress={() => onRemove(kind)} disabled={disabled} />}
  </View>;
}
const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: 8, flexDirection: 'row', alignItems: 'center', minHeight: 80 },
  action: { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 8 },
  thumbnail: { width: 56, height: 64, borderRadius: 6 }, icon: { width: 40, height: 48, alignItems: 'center', justifyContent: 'center' }, copy: { flex: 1, minWidth: 0, gap: 4 },
});
