import { useEffect } from 'react';
import { ActivityIndicator, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';

export default function GoogleCallback() {
  const router = useRouter(), { colors } = useTheme();
  const { account, ready, googlePending, googleNotice } = useAuth();
  useEffect(() => {
    if (Platform.OS === 'web') {
      // The opener owns PKCE/session exchange. Never print or render the URL.
      try { WebBrowser.maybeCompleteAuthSession(); }
      catch { /* Interrupted sign-in stays on the safe return screen. */ }
      finally { window.history.replaceState(null, '', '/auth/callback'); }
    }
  }, []);
  useEffect(() => { if (ready && account) router.replace('/home'); }, [account, ready, router]);
  const waiting = !ready || googlePending;
  return <Screen testID="screen-google-callback" title="SathChalo"
    footer={!waiting ? <Button label="Back to sign in" onPress={() => router.replace('/sign-in')} /> : undefined}>
    <AppText variant="title">{waiting ? 'Finishing sign-in' : 'Return to sign in'}</AppText>
    {waiting ? <ActivityIndicator accessibilityLabel="Finishing Google sign-in" color={colors.brand} />
      : <AppText tone="muted">{googleNotice || 'Sign-in was interrupted or this window was opened separately. Please try again from the app.'}</AppText>}
  </Screen>;
}
