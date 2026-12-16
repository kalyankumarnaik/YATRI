'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { ToastProvider } from '@yatri/ui';

type Theme = 'dark' | 'light';

interface AdminThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const AdminThemeContext = createContext<AdminThemeContextValue>({
  theme: 'dark',
  toggleTheme: () => undefined,
});

export function useAdminTheme() {
  return useContext(AdminThemeContext);
}

export function AdminProviders({ children }: { children: ReactNode }) {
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
    <AdminThemeContext.Provider value={{ theme, toggleTheme }}>
      <ToastProvider>{children}</ToastProvider>
    </AdminThemeContext.Provider>
  );
}
