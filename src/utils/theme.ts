export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'filesure-theme';

export function getInitialTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
  } catch (error) {
    console.error('[FileSure] Could not read saved theme preference:', error);
  }

  // Default to FileSure's light-first brand palette unless explicitly toggled.
  return 'light';
}

export function applyTheme(theme: ThemeMode): void {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}

export function persistTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch (error) {
    console.error('[FileSure] Could not save theme preference:', error);
  }
}
