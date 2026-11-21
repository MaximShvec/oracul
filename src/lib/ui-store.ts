import { create } from "zustand";

type UiState = {
  inputFocused: boolean;
  setInputFocused: (inputFocused: boolean) => void;
};

export const useUiStore = create<UiState>((set) => ({
  inputFocused: false,
  setInputFocused: (inputFocused) => set({ inputFocused }),
}));
