import { ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '@/features/auth/AuthProvider';
import { WelcomeScreen } from '@/features/onboarding/WelcomeScreen';
import { Screen } from '@/components/Screen';
export default function Index() {
  const { account, ready } = useAuth();
  if (!ready) return <Screen title="SathChalo"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  return account ? <Redirect href="/home" /> : <WelcomeScreen />;
}
