import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { PublicUser } from '../../features/auth/authApi';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthState {
  user: PublicUser | null;
  status: AuthStatus;
}

const initialState: AuthState = {
  user: null,
  // 'loading' until the one-time silent-refresh bootstrap on app load resolves.
  status: 'loading',
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<PublicUser>) {
      state.user = action.payload;
      state.status = 'authenticated';
    },
    clearCredentials(state) {
      state.user = null;
      state.status = 'unauthenticated';
    },
  },
});

export const { setCredentials, clearCredentials } = authSlice.actions;
export default authSlice.reducer;
