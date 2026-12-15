'use client';

import { create } from 'zustand';
import { UserRole } from '@yatri/types';

export interface AuthSessionUser {
  id: string;
  email: string;
  phone: string;
  fullName: string;
  role: UserRole;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
}

interface AuthState {
  user: AuthSessionUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  hydrated: boolean;
  setSession: (payload: {
    user: AuthSessionUser;
    accessToken: string;
    refreshToken: string;
  }) => void;
  clearSession: () => void;
  hydrate: () => void;
}

const STORAGE_KEY = 'yatri-auth-session';

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  hydrated: false,

  setSession: (payload) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    }
    set({
      user: payload.user,
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      hydrated: true,
    });
  },

  clearSession: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    set({ user: null, accessToken: null, refreshToken: null, hydrated: true });
  },

  hydrate: () => {
    if (typeof window === 'undefined') {
      set({ hydrated: true });
      return;
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        set({ hydrated: true });
        return;
      }
      const parsed = JSON.parse(raw) as {
        user: AuthSessionUser;
        accessToken: string;
        refreshToken: string;
      };
      set({ ...parsed, hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },
}));

export function getRoleLandingRoute(role: UserRole): string {
  switch (role) {
    case UserRole.SUPPORT_AGENT:
      return '/support';
    case UserRole.DRIVER:
      return process.env.NEXT_PUBLIC_CAPTAIN_URL ?? 'http://localhost:3002';
    case UserRole.FLEET_MANAGER:
      return process.env.NEXT_PUBLIC_FLEET_URL ?? 'http://localhost:3003';
    case UserRole.ADMIN:
      return process.env.NEXT_PUBLIC_ADMIN_URL ?? 'http://localhost:3004';
    default:
      return '/dashboard';
  }
}
