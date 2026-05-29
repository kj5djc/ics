import { useState } from 'preact/hooks';
import { route } from 'preact-router';
import { api } from '../api/client';
import { addToast } from '../signals/toasts';
import { AuthLayout } from '../layouts/AuthLayout';

export function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (password !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/register', { email, password, confirm_password: confirm });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <AuthLayout>
        <div class="text-center py-4">
          <p class="text-gray-700 text-sm">Check your email to verify your account.</p>
          <a href="/login" class="mt-4 inline-block text-sm text-blue-600 hover:underline">Back to sign in</a>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h2 class="text-xl font-semibold text-gray-900 mb-6">Create account</h2>
      {error && <p class="mb-4 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
      <form onSubmit={handleSubmit} class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input type="email" value={email} onInput={e => setEmail(e.target.value)} required
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
          <input type="password" value={password} onInput={e => setPassword(e.target.value)} required minLength={8}
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Confirm password</label>
          <input type="password" value={confirm} onInput={e => setConfirm(e.target.value)} required
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <button type="submit" disabled={loading}
          class="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p class="mt-4 text-center text-sm text-gray-500">
        Already have an account?{' '}
        <a href="/login" class="text-blue-600 hover:underline">Sign in</a>
      </p>
    </AuthLayout>
  );
}
