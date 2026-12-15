import { useAuthStore } from '@/store/auth-store';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const state = useAuthStore.getState();
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (state.accessToken) {
    headers.set('Authorization', `Bearer ${state.accessToken}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && state.refreshToken && !path.includes('/auth/refresh')) {
    const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: state.refreshToken }),
    });
    if (refreshRes.ok) {
      const tokens = (await refreshRes.json()) as {
        accessToken: string;
        refreshToken: string;
      };
      if (state.user) {
        state.setSession({
          user: state.user,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        });
      }
      headers.set('Authorization', `Bearer ${tokens.accessToken}`);
      const retry = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
      if (!retry.ok) {
        throw new Error(`API error (${retry.status})`);
      }
      return (await retry.json()) as T;
    }
    state.clearSession();
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { message?: string };
      if (errBody.message) message = errBody.message;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}
