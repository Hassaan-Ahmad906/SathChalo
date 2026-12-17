import { type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from './IconButton';
import { AppText } from '@/components/AppText';
import { colors, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { AppearanceControl } from '@/components/AppearanceControl';
import { BrandMark } from './BrandMark';
import { StepProgress, type Progress } from './StepProgress';

type ScreenProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  bottomNavigation?: ReactNode;
  onBack?: () => void;
  testID?: string;
  scrollable?: boolean;
  headerAction?: ReactNode;
  appearance?: boolean;
  progress?: Progress;
};

export function Screen({ title, subtitle, children, footer, bottomNavigation, onBack, testID, scrollable = true, headerAction, appearance = true, progress }: ScreenProps) {
  const { colors: palette } = useTheme();
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const needsScroll = viewportHeight > 0 && contentHeight > viewportHeight + 1;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.screen, { backgroundColor: palette.canvas }]} testID={testID}>
      <View style={styles.header}>
        <View style={[styles.titleRow, onBack && styles.titleRowWithBack]}>
          {onBack && <IconButton label="Go back" icon={ChevronLeft} onPress={onBack} />}
          {appearance && (!onBack || title === 'SathChalo') && <BrandMark size={title === 'SathChalo' ? 28 : 22} />}
          <AppText variant="heading" numberOfLines={1} accessibilityLabel={title} style={styles.title}>{title}</AppText>
          {headerAction}
          {appearance && <AppearanceControl />}
        </View>
        {subtitle && <AppText variant="caption" tone="muted">{subtitle}</AppText>}
        {progress && <StepProgress {...progress} />}
      </View>
      {scrollable ? <ScrollView
        testID={testID ? `${testID}-content` : undefined}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}
        onContentSizeChange={(_width, height) => setContentHeight(height)}
        scrollEnabled={needsScroll}
        showsVerticalScrollIndicator={false}
        persistentScrollbar={false}
        bounces={false}
        overScrollMode="never"
      >
        {children}
      </ScrollView> : <View style={styles.scroll}>{children}</View>}
      {footer && <View style={[styles.footer, { backgroundColor: palette.canvas }]}>{footer}</View>}
      {bottomNavigation}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  header: { paddingHorizontal: spacing.page, paddingTop: spacing.sm, paddingBottom: spacing.lg, gap: spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 28, gap: spacing.xs },
  titleRowWithBack: { minHeight: 48 },
  title: { flex: 1, minWidth: 0 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingTop: spacing.sm, paddingBottom: spacing.page, gap: spacing.lg },
  footer: { paddingHorizontal: spacing.page, paddingTop: spacing.md, paddingBottom: spacing.page, gap: spacing.sm },
});
