import { useState } from 'preact/hooks';
import { route } from 'preact-router';
import { startAuthentication } from '@simplewebauthn/browser';
import { api } from '../api/client';
import { authUser } from '../signals/auth';
import { addToast } from '../signals/toasts';
import { AuthLayout } from '../layouts/AuthLayout';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await api.post('/api/auth/login', { email, password });
      authUser.value = data.user;
      route('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePasskey() {
    setLoading(true);
    setError('');
    try {
      const options = await api.post('/api/passkeys/login/options');
      const credential = await startAuthentication(options);
      const data = await api.post('/api/passkeys/login/verify', credential);
      authUser.value = data.user;
      route('/dashboard');
    } catch (err) {
      setError(err.message || 'Passkey authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h2 class="text-xl font-semibold text-gray-900 mb-6">Sign in</h2>
      {error && <p class="mb-4 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
      <form onSubmit={handleSubmit} class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            type="email" value={email} onInput={e => setEmail(e.target.value)}
            required autocomplete="email"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
          <input
            type="password" value={password} onInput={e => setPassword(e.target.value)}
            required autocomplete="current-password"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          type="submit" disabled={loading}
          class="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <div class="mt-4">
        <button
          onClick={handlePasskey} disabled={loading}
          class="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          Sign in with passkey
        </button>
      </div>
      <p class="mt-4 text-center text-sm text-gray-500">
        <a href="/forgot-password" class="text-blue-600 hover:underline">Forgot password?</a>
        {' · '}
        <a href="/register" class="text-blue-600 hover:underline">Create account</a>
      </p>
    </AuthLayout>
  );
}
