import type { ReactElement, ReactNode } from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { render } from '@testing-library/react';
import authReducer, { type AuthState } from '../src/store/slices/authSlice';
import cartReducer, { type CartState } from '../src/store/slices/cartSlice';
import uiReducer, { type UiState } from '../src/store/slices/uiSlice';

type FullState = { auth: AuthState; cart: CartState; ui: UiState };
type TestPreloadedState = Partial<FullState>;

// configureStore's `preloadedState` option wants a fully-shaped state object (each
// slice populated), not a partial — so tests only specify the slice(s) they care
// about, and this fills in the rest from each reducer's own real default state
// (asking each reducer what it returns for an unrecognized init action), rather than
// duplicating slice defaults here where they'd silently drift out of sync.
function withDefaults(partial?: TestPreloadedState): FullState {
  return {
    auth: partial?.auth ?? authReducer(undefined, { type: '@@test/init' }),
    cart: partial?.cart ?? cartReducer(undefined, { type: '@@test/init' }),
    ui: partial?.ui ?? uiReducer(undefined, { type: '@@test/init' }),
  };
}

export function createTestStore(preloadedState?: TestPreloadedState) {
  return configureStore({
    reducer: { auth: authReducer, cart: cartReducer, ui: uiReducer },
    preloadedState: withDefaults(preloadedState),
  });
}

interface RenderOptions {
  preloadedState?: TestPreloadedState;
  route?: string;
}

export function renderWithProviders(ui: ReactElement, options: RenderOptions = {}) {
  const store = createTestStore(options.preloadedState);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={[options.route ?? '/']}>{children}</MemoryRouter>
        </QueryClientProvider>
      </Provider>
    );
  }

  return { store, ...render(ui, { wrapper: Wrapper }) };
}
