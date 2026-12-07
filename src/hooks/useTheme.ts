import { useCallback, useEffect, useState } from 'react';
import type { ThemeMode } from '../types/habit.ts';

export const THEME_COLOR_DARK = '#091424';
export const THEME_COLOR_LIGHT = '#F3F7FC';

export interface UseThemeResult {
  resolvedTheme: 'light' | 'dark';
  toggleQuickTheme: () => void;
}

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function useTheme(
  theme: ThemeMode,
  onChangeTheme: (nextTheme: ThemeMode) => void,
): UseThemeResult {
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(getSystemPrefersDark);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    theme === 'dark' || (theme === 'system' && systemPrefersDark) ? 'dark' : 'light';

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isDark = resolvedTheme === 'dark';
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = resolvedTheme;
    void root.offsetHeight;
    root.classList.remove('theme-switching');

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? THEME_COLOR_DARK : THEME_COLOR_LIGHT);
    }
  }, [resolvedTheme]);

  const toggleQuickTheme = useCallback(() => {
    onChangeTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [onChangeTheme, resolvedTheme]);

  return {
    resolvedTheme,
    toggleQuickTheme,
  };
}
