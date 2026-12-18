import { create } from 'zustand';
import type { ThemePreference } from '@/types/domain';

interface AppState {
  userId: string;
  themePreference: ThemePreference;
  isDbReady: boolean;
  dbError: string | null;
  setUserId: (userId: string) => void;
  setThemePreference: (theme: ThemePreference) => void;
  setDbReady: (ready: boolean) => void;
  setDbError: (error: string | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  userId: 'local-default-user',
  themePreference: 'dark',
  isDbReady: false,
  dbError: null,
  setUserId: (userId) => set({ userId }),
  setThemePreference: (themePreference) => set({ themePreference }),
  setDbReady: (isDbReady) => set({ isDbReady }),
  setDbError: (dbError) => set({ dbError }),
}));
