import { useEffect, useState } from 'preact/hooks';
import { route } from 'preact-router';
import { api } from '../../api/client';
import { addToast } from '../../signals/toasts';
import { AppLayout } from '../../layouts/AppLayout';

export function List() {
  const [data, setData] = useState({ forms: [], currentPage: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [undoAction, setUndoAction] = useState(null);

  async function load(page = 1) {
    setLoading(true);
    try {
      const d = await api.get(`/api/forms/ics205?page=${page}`);
      setData(d);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleDelete(form) {
    try {
      await api.delete(`/api/forms/ics205/${form.id}`);
      setData(d => ({ ...d, forms: d.forms.filter(f => f.id !== form.id) }));
      setUndoAction({ message: `"${form.incident_name}" deleted.`, formId: form.id });
      setTimeout(() => setUndoAction(a => a?.formId === form.id ? null : a), 8000);
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleUndo(formId) {
    try {
      await api.post(`/api/forms/ics205/${formId}/restore`);
      setUndoAction(null);
      load(data.currentPage);
      addToast('Form restored.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  return (
    <AppLayout>
      <div class="mb-6 flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">ICS-205 Radio Plans</h1>
          <a href="/dashboard" class="text-sm text-blue-600 hover:underline">← Dashboard</a>
        </div>
        <button onClick={() => route('/forms/ics205/new')}
          class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          New form
        </button>
      </div>

      {undoAction && (
        <div class="mb-4 flex items-center gap-3 rounded-lg bg-gray-800 px-4 py-3 text-white text-sm">
          <span>{undoAction.message}</span>
          <button onClick={() => handleUndo(undoAction.formId)} class="ml-auto font-medium underline">Undo</button>
        </div>
      )}

      {loading ? (
        <p class="text-sm text-gray-500">Loading…</p>
      ) : data.forms.length === 0 ? (
        <p class="text-sm text-gray-500">No radio plans yet.</p>
      ) : (
        <div class="space-y-2">
          {data.forms.map(form => (
            <div key={form.id} class="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3">
              <div>
                <p class="font-medium text-gray-900">{form.incident_name}</p>
                <p class="text-xs text-gray-400 mt-0.5">
                  {form.date_prepared ? new Date(form.date_prepared).toLocaleDateString() : ''}
                  {' · Updated '}{new Date(form.updated_at).toLocaleDateString()}
                </p>
              </div>
              <div class="flex items-center gap-2">
                <button onClick={() => route(`/forms/ics205/${form.id}/edit`)}
                  class="text-sm text-gray-600 border border-gray-300 rounded-lg px-3 py-1.5 hover:bg-gray-50">
                  Edit
                </button>
                <a href={`/api/forms/ics205/${form.id}/pdf`} target="_blank"
                  class="text-sm text-gray-600 border border-gray-300 rounded-lg px-3 py-1.5 hover:bg-gray-50">
                  PDF
                </a>
                <button onClick={() => handleDelete(form)}
                  class="text-sm text-red-600 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {data.totalPages > 1 && (
        <div class="mt-6 flex justify-center gap-2">
          {Array.from({ length: data.totalPages }, (_, i) => i + 1).map(p => (
            <button key={p} onClick={() => load(p)}
              class={`rounded-lg px-3 py-1.5 text-sm ${p === data.currentPage ? 'bg-blue-600 text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}>
              {p}
            </button>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
