import { Text, type TextProps } from 'react-native';

import { colors, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

type AppTextProps = TextProps & {
  variant?: keyof typeof typography;
  tone?: keyof typeof colors;
};

export function AppText({ variant = 'body', tone = 'ink', style, ...props }: AppTextProps) {
  const { colors: palette } = useTheme();
  return <Text {...props} style={[typography[variant], { color: palette[tone] }, style]} />;
}
