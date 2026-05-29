import { signal, computed } from '@preact/signals';

export const authUser = signal(null);
export const authLoading = signal(true);

export const isAuthenticated = computed(() => authUser.value !== null);

export async function loadCurrentUser() {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    const json = await res.json();
    authUser.value = json.data?.user || null;
  } catch {
    authUser.value = null;
  } finally {
    authLoading.value = false;
  }
}

export function clearAuth() {
  authUser.value = null;
}
