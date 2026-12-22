import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { colors as lightColors, darkColors, type Palette } from './tokens';

export type AppearanceChoice = 'system' | 'light' | 'dark';
const preferenceKey = 'sathchalo-appearance-v1';
const validChoice = (value: unknown): value is AppearanceChoice => value === 'system' || value === 'light' || value === 'dark';

type Theme = {
  colors: Palette;
  dark: boolean;
  choice: AppearanceChoice;
  setChoice: (choice: AppearanceChoice) => void;
  saveError: boolean;
};
const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [choice, setChoiceState] = useState<AppearanceChoice>('system');
  const [saveError, setSaveError] = useState(false);
  const changed = useRef(false);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const saved = Platform.OS === 'web' ? window.localStorage.getItem(preferenceKey) : await SecureStore.getItemAsync(preferenceKey);
        if (active && !changed.current && validChoice(saved)) setChoiceState(saved);
      } catch {
        // The system appearance remains usable if preference storage is unavailable.
      }
    }
    void restore();
    return () => { active = false; };
  }, []);

  const setChoice = useCallback((next: AppearanceChoice) => {
    changed.current = true;
    setChoiceState(next);
    setSaveError(false);
    async function persist() {
      try {
        if (Platform.OS === 'web') window.localStorage.setItem(preferenceKey, next);
        else await SecureStore.setItemAsync(preferenceKey, next);
      } catch { setSaveError(true); }
    }
    void persist();
  }, []);
  const dark = choice === 'dark' || (choice === 'system' && system === 'dark');

  return <ThemeContext.Provider value={{ colors: dark ? darkColors : lightColors, dark, choice, setChoice, saveError }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('ThemeProvider is required.');
  return theme;
}
