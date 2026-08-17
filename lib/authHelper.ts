import { UserProfile } from './types';
import { auth } from './firebase';
import { signOut } from 'firebase/auth';

const STORAGE_KEY = 'grobogan_auth_session';

export const DEFAULT_ADMIN: UserProfile = {
  uid: 'default-admin-uid',
  email: 'admin@grobogan.go.id',
  name: 'Super Admin Grobogan',
  role: 'admin',
  createdAt: Date.now(),
};

export const DEFAULT_MITRA: UserProfile = {
  uid: 'default-mitra-uid',
  email: 'mitra@grobogan.go.id',
  name: 'Mitra Usaha Grobogan',
  role: 'mitra',
  createdAt: Date.now(),
};

export function getLocalAuthUser(): UserProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function setLocalAuthUser(user: UserProfile) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}

export async function clearLocalAuthUser() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
  try {
    await signOut(auth);
  } catch (e) {
    console.warn('Firebase signout skipped:', e);
  }
}
