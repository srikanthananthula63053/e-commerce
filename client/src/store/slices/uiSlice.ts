import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface Toast {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

export interface UiState {
  isMobileMenuOpen: boolean;
  toasts: Toast[];
}

const initialState: UiState = {
  isMobileMenuOpen: false,
  toasts: [],
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleMobileMenu(state) {
      state.isMobileMenuOpen = !state.isMobileMenuOpen;
    },
    closeMobileMenu(state) {
      state.isMobileMenuOpen = false;
    },
    showToast: {
      reducer(state, action: PayloadAction<Toast>) {
        state.toasts.push(action.payload);
      },
      prepare(message: string, variant: Toast['variant'] = 'info') {
        return { payload: { id: crypto.randomUUID(), message, variant } };
      },
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const { toggleMobileMenu, closeMobileMenu, showToast, dismissToast } = uiSlice.actions;
export default uiSlice.reducer;
