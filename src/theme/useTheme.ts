import { useEffect, useState } from 'react';
import { useMediaQuery } from '../useMediaQuery';
import { loadSavedTheme, oppositeTheme, resolveTheme, saveTheme } from './theme';
import type { Theme, ThemeStorage } from './theme';

function browserStorage(): ThemeStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  const systemPrefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const [savedTheme, setSavedTheme] = useState(() => loadSavedTheme(browserStorage()));
  const theme = resolveTheme(savedTheme, systemPrefersDark);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = () => {
    const next = oppositeTheme(theme);
    saveTheme(browserStorage(), next);
    setSavedTheme(next);
  };

  return { theme, toggleTheme };
}
