import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, AppState, Platform, type StyleProp, type ViewStyle } from 'react-native';

/** Short, optional motion. Never hides content or delays an action. */
export function MotionView({ children, style, pulse = false }: { children: ReactNode; style?: StyleProp<ViewStyle>; pulse?: boolean }) {
  const [value] = useState(() => new Animated.Value(pulse ? 1 : 0));
  useEffect(() => {
    let alive = true, reduced = true, foreground = AppState.currentState === 'active';
    let animation: Animated.CompositeAnimation | undefined;
    const play = () => {
      animation?.stop(); value.setValue(pulse ? 1 : 0);
      if (!alive || reduced || !foreground) return;
      if (pulse) animation = Animated.loop(Animated.sequence([Animated.timing(value, { toValue: 0.65, duration: 900, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(value, { toValue: 1, duration: 900, useNativeDriver: Platform.OS !== 'web' })]));
      else { value.setValue(8); animation = Animated.timing(value, { toValue: 0, duration: 220, useNativeDriver: Platform.OS !== 'web' }); }
      animation.start();
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(v => { reduced = v; play(); }).catch(() => {});
    const reduce = AccessibilityInfo.addEventListener('reduceMotionChanged', v => { reduced = v; play(); });
    const app = AppState.addEventListener('change', v => { foreground = v === 'active'; play(); });
    const visibility = () => { foreground = document.visibilityState === 'visible'; play(); };
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', visibility);
    return () => { alive = false; animation?.stop(); reduce.remove(); app.remove(); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', visibility); };
  }, [value, pulse]);
  return <Animated.View style={[style, pulse ? { opacity: value } : { transform: [{ translateY: value }] }]}>{children}</Animated.View>;
}
