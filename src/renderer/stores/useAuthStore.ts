import { create } from 'zustand';
import { authService, type AuthUser } from '../services/authService';

interface AuthStore {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  login: async (username, password) => {
    set({ isLoading: true, error: null });
    try {
      const user = await authService.login(username, password);
      if (user) {
        set({ user, isAuthenticated: true, isLoading: false, error: null });
        return true;
      } else {
        set({ isLoading: false, error: 'Invalid username or password' });
        return false;
      }
    } catch (err) {
      set({ isLoading: false, error: 'Login failed. Please try again.' });
      return false;
    }
  },

  logout: () => {
    authService.logout();
    set({ user: null, isAuthenticated: false, error: null });
  },

  clearError: () => set({ error: null }),
}));
