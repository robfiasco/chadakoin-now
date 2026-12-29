import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { THEMES, Theme, ThemeId, DEFAULT_THEME_ID } from './themes';

const APP_GROUP = 'group.com.chadakoindigital.chadakoinnow';

async function writeThemeToWidget(id: ThemeId) {
  if (Platform.OS !== 'ios') return;
  try {
    const SharedGroupPreferences = require('react-native-shared-group-preferences').default;
    await SharedGroupPreferences.setItem('theme_id', id, APP_GROUP);
  } catch {}
}

const STORAGE_KEY = 'selectedThemeId';

interface ThemeContextValue {
  theme: Theme;
  // False until the saved theme has been read, so nothing paints in the
  // default colors first (the old navy flash on a non-default theme).
  themeReady: boolean;
  themeId: ThemeId;
  setThemeId: (id: ThemeId) => void;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const isThemeId = (v: unknown): v is ThemeId => typeof v === 'string' && THEMES.some(t => t.id === v);

// Web's AsyncStorage is localStorage under the same key, which can be read
// synchronously, so the very first render already has the right theme.
function readWebThemeSync(): ThemeId | null {
  if (Platform.OS !== 'web') return null;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isThemeId(saved) ? saved : DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [initial] = useState(readWebThemeSync);
  const [themeId, setThemeIdState] = useState<ThemeId>(initial ?? DEFAULT_THEME_ID);
  const [themeReady, setThemeReady] = useState(initial !== null);
  const theme = THEMES.find(t => t.id === themeId) ?? THEMES[0];

  useEffect(() => {
    if (themeReady) return;
    AsyncStorage.getItem(STORAGE_KEY)
      .then(saved => { if (isThemeId(saved)) setThemeIdState(saved); })
      .catch(() => {})
      .finally(() => setThemeReady(true));
  }, []);

  function setThemeId(id: ThemeId) {
    setThemeIdState(id);
    AsyncStorage.setItem(STORAGE_KEY, id).catch(() => {});
    writeThemeToWidget(id);
  }

  function cycleTheme() {
    const idx = THEMES.findIndex(t => t.id === themeId);
    const next = THEMES[(idx + 1) % THEMES.length];
    setThemeId(next.id);
  }

  return (
    <ThemeContext.Provider value={{ theme, themeId, themeReady, setThemeId, cycleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
