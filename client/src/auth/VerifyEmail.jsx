import { useEffect, useState } from 'preact/hooks';
import { api } from '../api/client';
import { AuthLayout } from '../layouts/AuthLayout';

export function VerifyEmail({ token }) {
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) { setStatus('error'); setMessage('Invalid verification link.'); return; }
    api.get(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(() => setStatus('success'))
      .catch(err => { setStatus('error'); setMessage(err.message); });
  }, [token]);

  return (
    <AuthLayout>
      {status === 'loading' && <p class="text-sm text-gray-600">Verifying your email…</p>}
      {status === 'success' && (
        <div class="text-center">
          <p class="text-sm text-green-700 font-medium mb-4">Email verified successfully!</p>
          <a href="/login" class="text-sm text-blue-600 hover:underline">Sign in</a>
        </div>
      )}
      {status === 'error' && (
        <div>
          <p class="text-sm text-red-600 mb-4">{message || 'Verification failed.'}</p>
          <a href="/login" class="text-sm text-blue-600 hover:underline">Back to sign in</a>
        </div>
      )}
    </AuthLayout>
  );
}
