import { useState } from 'preact/hooks';
import { route } from 'preact-router';
import { api } from '../../api/client';
import { addToast } from '../../signals/toasts';
import { AppLayout } from '../../layouts/AppLayout';

export function Import({ id }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleFileChange(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', f);
      const res = await fetch('/api/forms/ics205/import-csv', {
        method: 'POST',
        credentials: 'include',
        headers: { 'x-csrf-token': getCsrfToken() },
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Upload failed');
      setPreview(json.data.channels);
    } catch (err) {
      addToast(err.message, 'error');
      setPreview(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleImport() {
    if (!preview || !id) return;
    setSaving(true);
    try {
      const existing = await api.get(`/api/forms/ics205/${id}`);
      await api.put(`/api/forms/ics205/${id}`, {
        ...existing,
        radioChannels: preview,
      });
      addToast('Channels imported.', 'success');
      route(`/forms/ics205/${id}/edit`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function getCsrfToken() {
    const match = document.cookie.match(/x-csrf-token=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
  }

  return (
    <AppLayout>
      <div class="mb-6">
        <a href={`/forms/ics205/${id}/edit`} class="text-sm text-blue-600 hover:underline">← Back to form</a>
        <h1 class="text-2xl font-bold text-gray-900 mt-2">Import Radio Channels from CSV</h1>
        <p class="text-sm text-gray-500 mt-1">
          CSV must have columns: zone, channel_number, function, channel_name, assignment, rx_freq, rx_tone, tx_freq, tx_tone, mode, remarks
        </p>
      </div>

      <div class="rounded-xl border border-gray-200 bg-white p-6 max-w-xl">
        <div class="mb-4">
          <label class="block text-sm font-medium text-gray-700 mb-2">Select CSV file</label>
          <input type="file" accept=".csv" onChange={handleFileChange}
            class="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
        </div>

        {loading && <p class="text-sm text-gray-500">Parsing…</p>}

        {preview && (
          <div>
            <p class="text-sm text-gray-700 mb-3 font-medium">{preview.length} channels found:</p>
            <div class="overflow-x-auto mb-4">
              <table class="w-full text-xs border-collapse">
                <thead>
                  <tr class="bg-gray-50 border-b border-gray-200">
                    {['Zone','Ch','Function','Name','Assign','RX Freq','TX Freq','Mode'].map(h => (
                      <th key={h} class="px-2 py-1 text-left font-medium text-gray-600">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(0, 10).map((ch, i) => (
                    <tr key={i} class="border-b border-gray-100">
                      <td class="px-2 py-1">{ch.zone}</td>
                      <td class="px-2 py-1">{ch.channel_number}</td>
                      <td class="px-2 py-1">{ch.function}</td>
                      <td class="px-2 py-1">{ch.channel_name}</td>
                      <td class="px-2 py-1">{ch.assignment}</td>
                      <td class="px-2 py-1">{ch.rx_freq}</td>
                      <td class="px-2 py-1">{ch.tx_freq}</td>
                      <td class="px-2 py-1">{ch.mode}</td>
                    </tr>
                  ))}
                  {preview.length > 10 && (
                    <tr><td colspan="8" class="px-2 py-1 text-gray-400 italic">…and {preview.length - 10} more</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <p class="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2 mb-4">
              This will replace all existing channels on the form.
            </p>
            <button onClick={handleImport} disabled={saving}
              class="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Importing…' : 'Import channels'}
            </button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
