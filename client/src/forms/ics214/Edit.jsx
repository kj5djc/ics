import { useEffect, useState } from 'preact/hooks';
import { route } from 'preact-router';
import { api } from '../../api/client';
import { addToast } from '../../signals/toasts';
import { AppLayout } from '../../layouts/AppLayout';

export function Edit({ id }) {
  const [form, setForm] = useState(null);
  const [entries, setEntries] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [newContent, setNewContent] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [undoAction, setUndoAction] = useState(null);

  const CONTENT_MAX = 254;

  async function load(page = 1) {
    setLoading(true);
    try {
      const data = await api.get(`/api/forms/ics214/${id}?page=${page}`);
      setForm(data.form);
      setEntries(data.entries);
      setPagination({ currentPage: data.currentPage, totalPages: data.totalPages });
    } catch (err) {
      addToast(err.message, 'error');
      if (err.status === 404) route('/forms/ics214');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [id]);

  async function handleAddEntry(e) {
    e.preventDefault();
    if (!newContent.trim()) return;
    setAdding(true);
    try {
      await api.post(`/api/forms/ics214/${id}/entries`, { content: newContent.trim() });
      setNewContent('');
      load(1);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setAdding(false);
    }
  }

  async function handleDeleteEntry(entry) {
    try {
      await api.delete(`/api/forms/ics214/${id}/entries/${entry.id}`);
      setEntries(es => es.filter(e => e.id !== entry.id));
      setUndoAction({ message: 'Entry deleted.', entryId: entry.id });
      setTimeout(() => setUndoAction(a => a?.entryId === entry.id ? null : a), 8000);
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleUndoEntry(entryId) {
    try {
      await api.post(`/api/forms/ics214/${id}/entries/${entryId}/restore`);
      setUndoAction(null);
      load(pagination.currentPage);
      addToast('Entry restored.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleSaveEdit(entry) {
    try {
      await api.put(`/api/forms/ics214/${id}/entries/${entry.id}`, { content: editContent });
      setEditingId(null);
      load(pagination.currentPage);
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  if (loading) {
    return <AppLayout><p class="text-sm text-gray-500">Loading…</p></AppLayout>;
  }
  if (!form) return null;

  return (
    <AppLayout>
      <div class="mb-6">
        <a href="/forms/ics214" class="text-sm text-blue-600 hover:underline">← All activity logs</a>
        <div class="flex items-center justify-between mt-2">
          <h1 class="text-2xl font-bold text-gray-900">{form.name}</h1>
          <a href={`/api/forms/ics214/${id}/pdf`} target="_blank"
            class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Export PDF
          </a>
        </div>
        {form.description && <p class="text-sm text-gray-500 mt-1">{form.description}</p>}
      </div>

      <form onSubmit={handleAddEntry} class="mb-6 rounded-xl border border-gray-200 bg-white p-4" id="add-entry">
        <label class="block text-sm font-medium text-gray-700 mb-2">New activity entry</label>
        <div class="flex gap-3">
          <textarea
            value={newContent}
            onInput={e => setNewContent(e.target.value)}
            placeholder="Describe the activity…"
            maxLength={CONTENT_MAX}
            rows={2}
            class="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
          <button type="submit" disabled={adding || !newContent.trim()}
            class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 self-end">
            {adding ? 'Adding…' : 'Add'}
          </button>
        </div>
        <p class="text-xs text-gray-400 mt-1">{newContent.length}/{CONTENT_MAX}</p>
      </form>

      {undoAction && (
        <div class="mb-4 flex items-center gap-3 rounded-lg bg-gray-800 px-4 py-3 text-white text-sm">
          <span>{undoAction.message}</span>
          <button onClick={() => handleUndoEntry(undoAction.entryId)} class="ml-auto font-medium underline">Undo</button>
        </div>
      )}

      <div class="space-y-2">
        {entries.length === 0 && <p class="text-sm text-gray-500">No entries yet.</p>}
        {entries.map(entry => (
          <div key={entry.id} class="rounded-xl border border-gray-200 bg-white px-4 py-3">
            <div class="flex items-start justify-between gap-3">
              <p class="text-xs text-gray-400 whitespace-nowrap">
                {new Date(entry.created_at).toLocaleString()}
              </p>
              <div class="flex gap-2">
                <button onClick={() => { setEditingId(entry.id); setEditContent(entry.content); }}
                  class="text-xs text-gray-500 hover:text-gray-700">Edit</button>
                <button onClick={() => handleDeleteEntry(entry)}
                  class="text-xs text-red-600 hover:text-red-700">Delete</button>
              </div>
            </div>
            {editingId === entry.id ? (
              <div class="mt-2">
                <textarea
                  value={editContent}
                  onInput={e => setEditContent(e.target.value)}
                  maxLength={CONTENT_MAX}
                  rows={2}
                  class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
                <div class="flex gap-2 mt-2">
                  <button onClick={() => handleSaveEdit(entry)}
                    class="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700">Save</button>
                  <button onClick={() => setEditingId(null)}
                    class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
                </div>
              </div>
            ) : (
              <p class="text-sm text-gray-900 mt-1">{entry.content}</p>
            )}
          </div>
        ))}
      </div>

      {pagination.totalPages > 1 && (
        <div class="mt-6 flex justify-center gap-2">
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
            <button key={p} onClick={() => load(p)}
              class={`rounded-lg px-3 py-1.5 text-sm ${p === pagination.currentPage ? 'bg-blue-600 text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}>
              {p}
            </button>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
