import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';

export function SetupKey({ secret }: { secret: string }) {
  const [revealed, setRevealed] = useState(false);
  return <View style={styles.container}>
    <View style={styles.row}><AppText variant="label" style={styles.label}>Setup key</AppText>
      <IconButton label={revealed ? 'Hide setup key' : 'Show setup key'} icon={revealed ? EyeOff : Eye} onPress={() => setRevealed((value) => !value)} />
    </View>
    <AppText selectable={revealed} accessibilityLabel={revealed ? undefined : 'Authenticator setup key hidden'}>
      {revealed ? secret.match(/.{1,4}/g)?.join(' ') : '•••• •••• •••• ••••'}
    </AppText>
  </View>;
}
const styles = StyleSheet.create({ container: { gap: 4 }, row: { flexDirection: 'row', alignItems: 'center' }, label: { flex: 1 } });
