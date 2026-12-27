import { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Manrope_700Bold } from '@expo-google-fonts/manrope';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { colors } from '@/theme/tokens';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { StartupPrivacyGate } from '@/components/StartupPrivacyGate';
import { initializeNativeMedia } from '@/features/calls/nativeMedia';
import { CallProvider } from '@/features/calls/CallProvider';
import { ActivityAlertsProvider } from '@/features/notifications/ActivityAlertsProvider';
import { PushProvider } from '@/features/notifications/PushProvider';
import { BrandStartup } from '@/components/BrandStartup';

export default function RootLayout() {
  return <ThemeProvider><RootNavigator /></ThemeProvider>;
}

function RootNavigator() {
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  useEffect(() => { void initializeNativeMedia(); }, []);
  const { colors: palette, dark } = useTheme();
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Manrope_700Bold, GoogleSans_500Medium: require('../assets/fonts/GoogleSans-Medium.ttf') });

  if (error) {
    return <View style={[styles.loading, { backgroundColor: palette.canvas }]}><AppText>Unable to load SathChalo. Please restart the app.</AppText></View>;
  }

  if (!loaded || !introDone) {
    return <BrandStartup ready={loaded} onFinished={finishIntro} />;
  }

  return (
    <SafeAreaProvider><StartupPrivacyGate><AuthProvider>
      {Platform.OS === 'web' && <title>SathChalo</title>}
      <View style={[styles.page, { backgroundColor: palette.line }]}>
        <View style={[styles.app, { backgroundColor: palette.canvas }]}>
          <StatusBar style={dark ? 'light' : 'dark'} />
          <PushProvider><CallProvider><ActivityAlertsProvider><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }} /></ActivityAlertsProvider></CallProvider></PushProvider>
        </View>
      </View>
    </AuthProvider></StartupPrivacyGate></SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.line },
  app: { flex: 1, width: '100%', backgroundColor: colors.canvas, ...Platform.select({ web: { maxWidth: 393, alignSelf: 'center', paddingTop: 28 } }) },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.canvas },
});
