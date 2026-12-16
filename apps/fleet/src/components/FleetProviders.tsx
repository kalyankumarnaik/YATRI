'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { ToastProvider } from '@yatri/ui';

type Theme = 'dark' | 'light';

interface FleetThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const FleetThemeContext = createContext<FleetThemeContextValue>({
  theme: 'dark',
  toggleTheme: () => undefined,
});

export function useFleetTheme() {
  return useContext(FleetThemeContext);
}

export function FleetProviders({ children }: { children: ReactNode }) {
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
    <FleetThemeContext.Provider value={{ theme, toggleTheme }}>
      <ToastProvider>{children}</ToastProvider>
    </FleetThemeContext.Provider>
  );
}
