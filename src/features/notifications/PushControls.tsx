import { Platform } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormCard } from '@/components/FormCard';
import { usePush } from './PushProvider';
export function PushControls() {
  const push = usePush(); if (Platform.OS !== 'android') return null;
  return <FormCard>
    <AppText variant="label">Phone alerts</AppText>
    <AppText tone="muted">{push.enabled ? 'On for this account.' : push.available ? 'Booking, message and call updates.' : 'Your inbox is available. Phone alerts will be available when your account is eligible.'}</AppText>
    {!!push.notice && <AppText accessibilityRole="alert" tone="muted">{push.notice}</AppText>}
    {(push.enabled || push.cleanup) ? <Button label={push.cleanup ? 'Retry turning off alerts' : 'Turn off alerts'} kind="secondary" disabled={push.busy} onPress={push.disable} />
      : push.settings ? <Button label="Open Android settings" kind="secondary" onPress={push.openSettings} />
      : <Button label="Enable alerts" kind="secondary" disabled={push.busy || !push.available || !push.supported} onPress={push.enable} />}
  </FormCard>;
}
