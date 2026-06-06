import { create } from 'zustand';

interface ThemeStore {
  isDark: boolean;
  toggle: () => void;
  setTheme: (dark: boolean) => void;
}

export const useThemeStore = create<ThemeStore>((set) => ({
  isDark: true,
  toggle: () => set((state) => {
    const newDark = !state.isDark;
    document.body.classList.toggle('dark', newDark);
    document.body.classList.toggle('light', !newDark);
    localStorage.setItem('pfda-theme', newDark ? 'dark' : 'light');
    return { isDark: newDark };
  }),
  setTheme: (dark: boolean) => set(() => {
    document.body.classList.toggle('dark', dark);
    document.body.classList.toggle('light', !dark);
    localStorage.setItem('pfda-theme', dark ? 'dark' : 'light');
    return { isDark: dark };
  }),
}));

// Initialize from localStorage
const savedTheme = localStorage.getItem('pfda-theme');
if (savedTheme === 'light') {
  useThemeStore.getState().setTheme(false);
}
