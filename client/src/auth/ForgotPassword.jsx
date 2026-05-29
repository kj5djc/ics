import { useState } from 'preact/hooks';
import { api } from '../api/client';
import { AuthLayout } from '../layouts/AuthLayout';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/forgot-password', { email });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h2 class="text-xl font-semibold text-gray-900 mb-6">Reset password</h2>
      {done ? (
        <p class="text-sm text-gray-700">
          If that email is registered, a reset link has been sent. Check your inbox.
        </p>
      ) : (
        <>
          {error && <p class="mb-4 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          <form onSubmit={handleSubmit} class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={email} onInput={e => setEmail(e.target.value)} required
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <button type="submit" disabled={loading}
              class="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        </>
      )}
      <p class="mt-4 text-center text-sm text-gray-500">
        <a href="/login" class="text-blue-600 hover:underline">Back to sign in</a>
      </p>
    </AuthLayout>
  );
}
