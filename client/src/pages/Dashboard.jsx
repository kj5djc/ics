import { useEffect, useState } from 'preact/hooks';
import { api } from '../api/client';
import { AppLayout } from '../layouts/AppLayout';
import { addToast } from '../signals/toasts';
import { SignalIcon, ClipboardDocumentListIcon } from '@heroicons/react/24/outline';

const FORM_ICONS = {
  ics205: SignalIcon,
  ics214: ClipboardDocumentListIcon,
};

export function Dashboard() {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadForms() {
      try {
        const data = await api.get('/api/forms');
        setForms(data);
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    }
    loadForms();
  }, []);

  return (
    <AppLayout>
      <div class="mb-8">
        <h1 class="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p class="text-sm text-gray-500 mt-1">Select a form type to get started</p>
      </div>
      {loading ? (
        <p class="text-sm text-gray-500">Loading…</p>
      ) : (
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {forms.map(form => (
            <a
              key={form.id}
              href={`/forms/${form.id}`}
              class="block rounded-xl border border-gray-200 bg-white p-6 hover:border-blue-500 hover:shadow-sm transition-all"
            >
              {(() => { const Icon = FORM_ICONS[form.id]; return Icon ? <Icon class="h-6 w-6 text-blue-600 mb-3" /> : null; })()}
              <h2 class="text-base font-semibold text-gray-900">{form.label}</h2>
              <p class="text-sm text-gray-500 mt-1">{form.title}</p>
            </a>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
