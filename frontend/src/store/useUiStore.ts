import { create } from 'zustand';

interface UiState {
  isNavScrolled: boolean;
  setNavScrolled: (scrolled: boolean) => void;
  cursorActive: boolean;
  setCursorActive: (active: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  isNavScrolled: false,
  setNavScrolled: (isNavScrolled) => set({ isNavScrolled }),
  cursorActive: false,
  setCursorActive: (cursorActive) => set({ cursorActive }),
}));
