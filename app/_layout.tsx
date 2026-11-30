import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Manrope_700Bold } from '@expo-google-fonts/manrope';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { colors } from '@/theme/tokens';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Manrope_700Bold });

  if (error) {
    return <View style={styles.loading}><AppText>Unable to load SathChalo. Please restart the app.</AppText></View>;
  }

  if (!loaded) {
    return <View style={styles.loading}><ActivityIndicator accessibilityLabel="Loading SathChalo" color={colors.brand} /></View>;
  }

  return (
    <SafeAreaProvider>
      <View style={styles.page}>
        <View style={styles.app}>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }} />
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.line },
  app: { flex: 1, width: '100%', backgroundColor: colors.canvas, ...Platform.select({ web: { maxWidth: 393, alignSelf: 'center', paddingTop: 28 } }) },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.canvas },
});
