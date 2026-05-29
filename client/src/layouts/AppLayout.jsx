import { route } from 'preact-router';
import { authUser, clearAuth } from '../signals/auth';
import { api } from '../api/client';
import { addToast } from '../signals/toasts';

async function handleLogout() {
  try {
    await api.post('/api/auth/logout');
    clearAuth();
    route('/login');
  } catch {
    addToast('Logout failed', 'error');
  }
}

export function AppLayout({ children }) {
  const user = authUser.value;
  return (
    <div class="min-h-screen bg-gray-50">
      <nav class="bg-white border-b border-gray-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex justify-between h-16 items-center">
            <a href="/dashboard" class="text-xl font-bold text-gray-900">ICS Forms</a>
            <div class="flex items-center gap-4">
              <a href="/account" class="text-sm text-gray-600 hover:text-gray-900">{user?.email}</a>
              <button
                onClick={handleLogout}
                class="text-sm text-gray-600 hover:text-gray-900"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </nav>
      <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
