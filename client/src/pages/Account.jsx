import { useEffect, useState } from 'preact/hooks';
import { startRegistration } from '@simplewebauthn/browser';
import { api } from '../api/client';
import { authUser } from '../signals/auth';
import { addToast } from '../signals/toasts';
import { AppLayout } from '../layouts/AppLayout';

export function Account() {
  const [passkeys, setPasskeys] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadPasskeys() {
    try {
      const data = await api.get('/api/account');
      setPasskeys(data.passkeys);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadPasskeys(); }, []);

  async function addPasskey() {
    try {
      const options = await api.post('/api/passkeys/register/options');
      const credential = await startRegistration(options);
      await api.post('/api/passkeys/register/verify', credential);
      addToast('Passkey added.', 'success');
      loadPasskeys();
    } catch (err) {
      addToast(err.message || 'Failed to add passkey.', 'error');
    }
  }

  async function deletePasskey(id) {
    try {
      await api.delete(`/api/passkeys/${encodeURIComponent(id)}`);
      addToast('Passkey removed.', 'success');
      setPasskeys(p => p.filter(pk => pk.id !== id));
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  const user = authUser.value;

  return (
    <AppLayout>
      <div class="max-w-lg">
        <h1 class="text-2xl font-bold text-gray-900 mb-8">Account</h1>
        <section class="mb-8">
          <h2 class="text-base font-semibold text-gray-900 mb-2">Email</h2>
          <p class="text-sm text-gray-600">{user?.email}</p>
        </section>
        <section>
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-semibold text-gray-900">Passkeys</h2>
            <button
              onClick={addPasskey}
              class="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Add passkey
            </button>
          </div>
          {loading ? (
            <p class="text-sm text-gray-500">Loading…</p>
          ) : passkeys.length === 0 ? (
            <p class="text-sm text-gray-500">No passkeys registered.</p>
          ) : (
            <ul class="space-y-2">
              {passkeys.map(pk => (
                <li key={pk.id} class="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3">
                  <div>
                    <p class="text-sm font-medium text-gray-900">{pk.name || 'Passkey'}</p>
                    <p class="text-xs text-gray-500">{pk.device_type} · Added {new Date(pk.created_at).toLocaleDateString()}</p>
                  </div>
                  <button
                    onClick={() => deletePasskey(pk.id)}
                    class="text-sm text-red-600 hover:text-red-700"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
