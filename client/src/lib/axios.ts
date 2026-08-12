import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:4010/api/v1';

export const api = axios.create({
  baseURL,
  // Sends/receives the httpOnly refresh cookie across the client/server origin boundary.
  withCredentials: true,
});

let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

interface RefreshResult {
  accessToken: string;
  user: unknown;
}

// Queues concurrent callers behind a single in-flight /auth/refresh call, so we only ever
// call it once even if several things want a new token at the same moment. This matters
// beyond just the 401-retry path below: React StrictMode double-invokes effects in dev,
// so AuthBootstrap's on-load bootstrapSession() (authApi.ts) fires twice in a row too —
// without sharing this same promise, both calls would race the same (single-use) refresh
// token, and the loser would trip the server's reuse-detection and revoke the session.
let refreshPromise: Promise<RefreshResult | null> | null = null;

export async function refreshSession(): Promise<RefreshResult | null> {
  if (!refreshPromise) {
    refreshPromise = api
      .post<{ success: true; data: { accessToken: string; user: unknown } }>('/auth/refresh')
      .then((res) => {
        setAccessToken(res.data.data.accessToken);
        return { accessToken: res.data.data.accessToken, user: res.data.data.user };
      })
      .catch(() => {
        setAccessToken(null);
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function refreshAccessToken(): Promise<string | null> {
  const result = await refreshSession();
  return result?.accessToken ?? null;
}

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const status = error.response?.status;
    // /auth/refresh itself must be excluded too — otherwise a 401 here (missing/expired/
    // invalid refresh cookie, the common "not logged in" case) triggers refreshAccessToken(),
    // which calls /auth/refresh again, which 401s and triggers the same retry branch again:
    // the second call reuses the still-pending refreshPromise from the first (a promise
    // awaiting itself), deadlocking forever instead of cleanly resolving to "logged out."
    const isAuthEndpoint =
      config?.url?.includes('/auth/login') ||
      config?.url?.includes('/auth/register') ||
      config?.url?.includes('/auth/refresh');

    if (status === 401 && config && !config._retried && !isAuthEndpoint) {
      config._retried = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        config.headers.Authorization = `Bearer ${newToken}`;
        return api(config);
      }
    }

    return Promise.reject(error);
  },
);
