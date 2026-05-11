/**
 * Theme management hook.
 * Supports dark, light, and system modes with persistence.
 */

import { useCallback, useEffect } from 'react';
import { useApp } from '@/store/appStore';
import { getSetting, setSetting } from '@/services/persistence';
import type { AppSettings } from '@/shared/types';

export function useTheme() {
  const { state, updateSettings } = useApp();
  const theme = state.settings.theme;

  // Apply theme class to <html> element
  useEffect(() => {
    const root = document.documentElement;

    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', prefersDark);

      const handler = (e: MediaQueryListEvent) => root.classList.toggle('dark', e.matches);
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }

    root.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Load saved theme on mount
  useEffect(() => {
    getSetting('theme').then((saved) => {
      if (saved && ['light', 'dark', 'system'].includes(saved)) {
        updateSettings({ theme: saved as AppSettings['theme'] });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setTheme = useCallback((newTheme: AppSettings['theme']) => {
    updateSettings({ theme: newTheme });
    setSetting('theme', newTheme);
  }, [updateSettings]);

  return { theme, setTheme };
}
