import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BackIcon from '../../assets/figma/chevron-left.svg';
import { AppText } from '@/components/AppText';
import { colors, spacing } from '@/theme/tokens';
import { useCompactLayout } from '@/theme/useCompactLayout';

type ScreenProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  onBack?: () => void;
  testID?: string;
};

export function Screen({ title, subtitle, children, footer, onBack, testID }: ScreenProps) {
  const compact = useCompactLayout();
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const needsScroll = viewportHeight > 0 && contentHeight > viewportHeight + 1;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen} testID={testID}>
      <View style={[styles.header, compact && styles.compactHeader]}>
        <View style={[styles.titleRow, onBack && styles.titleRowWithBack]}>
          {onBack && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={onBack}
              style={styles.back}
            >
              <BackIcon />
            </Pressable>
          )}
          <AppText variant="heading" style={styles.title}>{title}</AppText>
        </View>
        <AppText variant="caption" tone="muted">{subtitle}</AppText>
      </View>
      <ScrollView
        testID={testID ? `${testID}-content` : undefined}
        style={styles.scroll}
        contentContainerStyle={[styles.content, compact && styles.compactContent]}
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
      {footer && <View style={[styles.footer, compact && styles.compactFooter]}>{footer}</View>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.xs },
  compactHeader: { paddingBottom: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 28, gap: spacing.xs },
  titleRowWithBack: { minHeight: 48 },
  title: { flexShrink: 1 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingTop: spacing.sm, paddingBottom: spacing.page, gap: spacing.lg },
  compactContent: { gap: spacing.sm, paddingBottom: spacing.md },
  footer: { paddingHorizontal: spacing.page, paddingTop: spacing.md, paddingBottom: spacing.page, gap: spacing.sm },
  compactFooter: { paddingTop: spacing.sm, paddingBottom: spacing.lg },
});
