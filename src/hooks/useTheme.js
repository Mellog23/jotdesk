import { useCallback, useState } from 'react';

export function useTheme() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  );

  const toggleTheme = useCallback(() => {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      localStorage.setItem('jotdesk:theme', next);
    } catch {
      /* theme still applies for this visit */
    }
    setTheme(next);
  }, []);

  return { theme, toggleTheme };
}
