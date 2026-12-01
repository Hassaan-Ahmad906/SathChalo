import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BackIcon from '../../assets/figma/chevron-left.svg';
import { AppText } from '@/components/AppText';
import { colors, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { AppearanceControl } from '@/components/AppearanceControl';

type ScreenProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  onBack?: () => void;
  testID?: string;
};

export function Screen({ title, subtitle, children, footer, onBack, testID }: ScreenProps) {
  const { colors: palette } = useTheme();
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const needsScroll = viewportHeight > 0 && contentHeight > viewportHeight + 1;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.screen, { backgroundColor: palette.canvas }]} testID={testID}>
      <View style={styles.header}>
        <View style={[styles.titleRow, onBack && styles.titleRowWithBack]}>
          {onBack && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={onBack}
              style={styles.back}
            >
              <View style={{ backgroundColor: palette.iconCanvas, borderRadius: 12 }}><BackIcon /></View>
            </Pressable>
          )}
          <AppText variant="heading" style={styles.title}>{title}</AppText>
          <AppearanceControl />
        </View>
        <AppText variant="caption" tone="muted">{subtitle}</AppText>
      </View>
      <ScrollView
        testID={testID ? `${testID}-content` : undefined}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}
        onContentSizeChange={(_width, height) => setContentHeight(height)}
        scrollEnabled={needsScroll}
        showsVerticalScrollIndicator={needsScroll}
        persistentScrollbar={needsScroll}
        bounces={false}
        overScrollMode="never"
      >
        {children}
      </ScrollView>
      {footer && <View style={[styles.footer, { backgroundColor: palette.canvas }]}>{footer}</View>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 28, gap: spacing.xs },
  titleRowWithBack: { minHeight: 48 },
  title: { flex: 1 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingTop: spacing.sm, paddingBottom: spacing.page, gap: spacing.lg },
  footer: { paddingHorizontal: spacing.page, paddingTop: spacing.md, paddingBottom: spacing.page, gap: spacing.sm },
});
