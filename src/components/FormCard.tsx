import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { elevation } from '@/theme/elevation';

export function FormCard({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.card, elevation.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>{children}</View>;
}

const styles = StyleSheet.create({ card: { padding: 20, gap: 20, borderRadius: 24, borderWidth: 1 } });
