import { Platform, Switch, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormCard } from '@/components/FormCard';
import Bell from 'lucide-react-native/icons/bell';
import Sparkles from 'lucide-react-native/icons/sparkles';
import { useTheme } from '@/theme/ThemeProvider';
import { usePush } from './PushProvider';
export function PushControls() {
  const push = usePush(), { colors } = useTheme(); if (Platform.OS !== 'android') return null;
  return <FormCard>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Bell size={20} color={colors.brandDark} aria-hidden /><AppText variant="heading">Phone alerts</AppText></View>
    <AppText tone="muted">{push.enabled ? 'On for this account.' : push.available ? 'Booking, message and call updates.' : 'Your inbox is available. Phone alerts will be available when your account is eligible.'}</AppText>
    {!!push.notice && <AppText accessibilityRole="alert" tone="muted">{push.notice}</AppText>}
    {(push.enabled || push.cleanup) ? <Button label={push.cleanup ? 'Retry turning off alerts' : 'Turn off alerts'} kind="secondary" disabled={push.busy} onPress={push.disable} />
      : push.settings ? <Button label="Open Android settings" kind="secondary" onPress={push.openSettings} />
      : <Button label="Enable alerts" kind="secondary" disabled={push.busy || !push.available || !push.supported} onPress={push.enable} />}
    <View style={{ borderTopWidth: 1, borderColor: colors.line, paddingTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Sparkles size={20} color={colors.brandDark} aria-hidden /><View style={{ flex: 1, minWidth: 0 }}><AppText variant="label">Commute tips</AppText><AppText variant="caption" tone="muted">Optional weekly inspiration</AppText></View><Switch accessibilityLabel="Optional commute tips" value={push.tipsEnabled} disabled={push.tipsBusy} onValueChange={push.toggleTips} trackColor={{ false: colors.line, true: colors.brand }} /></View>
  </FormCard>;
}
