import {createContext, useContext, useEffect, useState} from 'react';

const KEY = 'oddfit-theme';
const ThemeCtx = createContext({theme: 'light', toggle: () => {}});
export const useTheme = () => useContext(ThemeCtx);

const initial = () => {
  try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
};

export function ThemeProvider({children}) {
  const [theme, setTheme] = useState(initial);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0e0e0f' : '#fafaf8');
    try { localStorage.setItem(KEY, theme); } catch { /* storage unavailable */ }
  }, [theme]);
  const toggle = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'));
  return <ThemeCtx.Provider value={{theme, toggle}}>{children}</ThemeCtx.Provider>;
}
