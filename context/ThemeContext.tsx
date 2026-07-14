import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { getTheme, Theme, ThemeMode } from '@/lib/theme';

type ThemeContextType = {
  theme: Theme;
  mode: ThemeMode;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextType>({
  theme: getTheme('light'),
  mode: 'light',
  toggleTheme: () => {},
  setMode: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('light');

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem('fasotontine_theme') : null;
    if (stored === 'dark' || stored === 'light') {
      setMode(stored);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('fasotontine_theme', mode);
    }
  }, [mode]);

  function toggleTheme() {
    setMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  }

  const theme = getTheme(mode);

  return (
    <ThemeContext.Provider value={{ theme, mode, toggleTheme, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
