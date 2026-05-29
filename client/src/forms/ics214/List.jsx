import { useEffect, useState } from 'preact/hooks';
import { route } from 'preact-router';
import { api } from '../../api/client';
import { addToast } from '../../signals/toasts';
import { AppLayout } from '../../layouts/AppLayout';

export function List() {
  const [data, setData] = useState({ forms: [], currentPage: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);
  const [undoAction, setUndoAction] = useState(null);

  async function load(page = 1) {
    setLoading(true);
    try {
      const d = await api.get(`/api/forms/ics214?page=${page}`);
      setData(d);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const result = await api.post('/api/forms/ics214', { name: newName.trim(), description: newDesc.trim() || undefined });
      addToast('Activity log created.', 'success');
      route(`/forms/ics214/${result.id}`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(form) {
    try {
      await api.delete(`/api/forms/ics214/${form.id}`);
      setData(d => ({ ...d, forms: d.forms.filter(f => f.id !== form.id) }));
      setUndoAction({ message: `"${form.name}" deleted.`, formId: form.id });
      setTimeout(() => setUndoAction(a => a?.formId === form.id ? null : a), 8000);
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleUndo(formId) {
    try {
      await api.post(`/api/forms/ics214/${formId}/restore`);
      setUndoAction(null);
      load(data.currentPage);
      addToast('Activity log restored.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  return (
    <AppLayout>
      <div class="mb-6 flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">ICS-214 Activity Logs</h1>
          <a href="/dashboard" class="text-sm text-blue-600 hover:underline">← Dashboard</a>
        </div>
      </div>

      <form onSubmit={handleCreate} class="mb-8 rounded-xl border border-gray-200 bg-white p-4 flex gap-3 items-end">
        <div class="flex-1">
          <label class="block text-sm font-medium text-gray-700 mb-1">New activity log</label>
          <input value={newName} onInput={e => setNewName(e.target.value)} placeholder="Incident name" required
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div class="flex-1">
          <label class="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
          <input value={newDesc} onInput={e => setNewDesc(e.target.value)} placeholder="Optional description"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <button type="submit" disabled={creating}
          class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap">
          {creating ? 'Creating…' : 'Create'}
        </button>
      </form>

      {undoAction && (
        <div class="mb-4 flex items-center gap-3 rounded-lg bg-gray-800 px-4 py-3 text-white text-sm">
          <span>{undoAction.message}</span>
          <button onClick={() => handleUndo(undoAction.formId)} class="ml-auto font-medium underline">Undo</button>
        </div>
      )}

      {loading ? (
        <p class="text-sm text-gray-500">Loading…</p>
      ) : data.forms.length === 0 ? (
        <p class="text-sm text-gray-500">No activity logs yet.</p>
      ) : (
        <div class="space-y-2">
          {data.forms.map(form => (
            <div key={form.id} class="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3">
              <div>
                <a href={`/forms/ics214/${form.id}`} class="font-medium text-gray-900 hover:text-blue-600">{form.name}</a>
                {form.description && <p class="text-xs text-gray-500 mt-0.5">{form.description}</p>}
                <p class="text-xs text-gray-400 mt-0.5">{form.entry_count} entries · {new Date(form.created_at).toLocaleDateString()}</p>
              </div>
              <div class="flex items-center gap-2">
                <a href={`/api/forms/ics214/${form.id}/pdf`} target="_blank"
                  class="text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg px-3 py-1.5 hover:bg-gray-50">
                  PDF
                </a>
                <button onClick={() => handleDelete(form)}
                  class="text-sm text-red-600 hover:text-red-700 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50">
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
