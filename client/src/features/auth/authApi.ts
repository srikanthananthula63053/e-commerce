import { api, setAccessToken, refreshSession } from '../../lib/axios';

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: 'CUSTOMER' | 'ADMIN';
  createdAt: string;
}

interface AuthEnvelope {
  success: true;
  data: { user: PublicUser; accessToken: string };
}

export async function register(input: {
  email: string;
  password: string;
  name: string;
}): Promise<PublicUser> {
  const res = await api.post<AuthEnvelope>('/auth/register', input);
  setAccessToken(res.data.data.accessToken);
  return res.data.data.user;
}

export async function login(input: { email: string; password: string }): Promise<PublicUser> {
  const res = await api.post<AuthEnvelope>('/auth/login', input);
  setAccessToken(res.data.data.accessToken);
  return res.data.data.user;
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout').catch(() => undefined);
  setAccessToken(null);
}

export async function fetchMe(): Promise<PublicUser> {
  const res = await api.get<{ success: true; data: { user: PublicUser } }>('/auth/me');
  return res.data.data.user;
}

// Attempts a silent session restore via the httpOnly refresh cookie — used once on app load.
// Goes through the shared, deduplicated refreshSession() (see axios.ts) rather than calling
// /auth/refresh directly — React StrictMode double-invokes the effect that calls this in
// dev, and without sharing that dedup, the second call would reuse an already-rotated
// refresh token and trip the server's reuse-detection, revoking the session it just started.
export async function bootstrapSession(): Promise<PublicUser | null> {
  const result = await refreshSession();
  return (result?.user as PublicUser | undefined) ?? null;
}
