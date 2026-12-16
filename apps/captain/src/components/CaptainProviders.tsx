'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { ToastProvider } from '@yatri/ui';

type Theme = 'dark' | 'light';

interface CaptainThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const CaptainThemeContext = createContext<CaptainThemeContextValue>({
  theme: 'dark',
  toggleTheme: () => undefined,
});

export function useCaptainTheme() {
  return useContext(CaptainThemeContext);
}

export function CaptainProviders({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('dark');

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next === 'dark');
        document.documentElement.setAttribute('data-theme', next);
      }
      return next;
    });
  }, []);

  return (
    <CaptainThemeContext.Provider value={{ theme, toggleTheme }}>
      <ToastProvider>{children}</ToastProvider>
    </CaptainThemeContext.Provider>
  );
}
