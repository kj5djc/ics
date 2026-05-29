import { useEffect, useState } from 'preact/hooks';
import { route } from 'preact-router';
import { api } from '../../api/client';
import { addToast } from '../../signals/toasts';
import { AppLayout } from '../../layouts/AppLayout';

const EMPTY_CHANNEL = { zone: '', channel_number: '', function: '', channel_name: '', assignment: '', rx_freq: '', rx_tone: '', tx_freq: '', tx_tone: '', mode: '', remarks: '' };

const MODES = ['', 'A', 'D', 'M'];

export function Edit({ id }) {
  const isNew = !id || id === 'new';
  const [form, setForm] = useState({
    incident_name: '', date_prepared: '', time_prepared: '',
    operational_period_date_from: '', operational_period_date_to: '',
    operational_period_time_from: '', operational_period_time_to: '',
    special_instructions: '', prepared_by_name: '', prepared_by_position: '',
    approved_by_name: '', approved_by_datetime: '',
    radioChannels: [],
  });
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [channelFunctions, setChannelFunctions] = useState([]);

  useEffect(() => {
    api.get('/api/forms/ics205/channel-functions').then(fns => setChannelFunctions(fns)).catch(() => {});
    if (!isNew) {
      api.get(`/api/forms/ics205/${id}`)
        .then(data => { setForm({ ...data, radioChannels: data.radioChannels || [] }); })
        .catch(err => { addToast(err.message, 'error'); route('/forms/ics205'); })
        .finally(() => setLoading(false));
    }
  }, [id]);

  function setField(field, value) {
    setForm(f => ({ ...f, [field]: value }));
  }

  function setChannel(idx, field, value) {
    setForm(f => {
      const channels = [...f.radioChannels];
      channels[idx] = { ...channels[idx], [field]: value };
      return { ...f, radioChannels: channels };
    });
  }

  function addChannel() {
    setForm(f => ({ ...f, radioChannels: [...f.radioChannels, { ...EMPTY_CHANNEL }] }));
  }

  function removeChannel(idx) {
    setForm(f => ({ ...f, radioChannels: f.radioChannels.filter((_, i) => i !== idx) }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (isNew) {
        const result = await api.post('/api/forms/ics205', form);
        addToast('Form created.', 'success');
        route(`/forms/ics205/${result.id}/edit`);
      } else {
        await api.put(`/api/forms/ics205/${id}`, form);
        addToast('Form saved.', 'success');
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <AppLayout><p class="text-sm text-gray-500">Loading…</p></AppLayout>;

  return (
    <AppLayout>
      <div class="mb-6">
        <a href="/forms/ics205" class="text-sm text-blue-600 hover:underline">← All radio plans</a>
        <h1 class="text-2xl font-bold text-gray-900 mt-2">{isNew ? 'New ICS-205' : 'Edit ICS-205'}</h1>
      </div>

      <form onSubmit={handleSave} class="space-y-6">
        <section class="rounded-xl border border-gray-200 bg-white p-6">
          <h2 class="text-base font-semibold text-gray-900 mb-4">Incident Information</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="sm:col-span-2">
              <label class="block text-sm font-medium text-gray-700 mb-1">Incident Name *</label>
              <input value={form.incident_name} onInput={e => setField('incident_name', e.target.value)} required
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Date Prepared</label>
              <input type="date" value={form.date_prepared} onInput={e => setField('date_prepared', e.target.value)}
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Time Prepared</label>
              <input type="time" value={form.time_prepared} onInput={e => setField('time_prepared', e.target.value)}
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Op Period From</label>
              <input type="date" value={form.operational_period_date_from} onInput={e => setField('operational_period_date_from', e.target.value)}
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Op Period To</label>
              <input type="date" value={form.operational_period_date_to} onInput={e => setField('operational_period_date_to', e.target.value)}
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Time From</label>
              <input type="time" value={form.operational_period_time_from} onInput={e => setField('operational_period_time_from', e.target.value)}
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Time To</label>
              <input type="time" value={form.operational_period_time_to} onInput={e => setField('operational_period_time_to', e.target.value)}
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-sm font-medium text-gray-700 mb-1">Special Instructions</label>
              <textarea value={form.special_instructions} onInput={e => setField('special_instructions', e.target.value)}
                rows={3}
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Prepared By</label>
              <input value={form.prepared_by_name} onInput={e => setField('prepared_by_name', e.target.value)}
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Position</label>
              <input value={form.prepared_by_position} onInput={e => setField('prepared_by_position', e.target.value)}
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
        </section>

        <section class="rounded-xl border border-gray-200 bg-white p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-semibold text-gray-900">Radio Channels</h2>
            <div class="flex gap-2">
              {!isNew && (
                <a href={`/forms/ics205/${id}/import`}
                  class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
                  Import CSV
                </a>
              )}
              <button type="button" onClick={addChannel}
                class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
                + Add channel
              </button>
            </div>
          </div>

          {form.radioChannels.length === 0 ? (
            <p class="text-sm text-gray-500">No channels yet.</p>
          ) : (
            <div class="overflow-x-auto">
              <table class="w-full text-xs">
                <thead>
                  <tr class="border-b border-gray-200 text-gray-500 text-left">
                    {['Zone','Ch','Function','Name','Assignment','RX Freq','RX Tone','TX Freq','TX Tone','Mode','Remarks',''].map(h => (
                      <th key={h} class="pb-2 pr-2 font-medium whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {form.radioChannels.map((ch, idx) => (
                    <tr key={idx} class="border-b border-gray-100">
                      {['zone','channel_number','assignment','rx_freq','rx_tone','tx_freq','tx_tone','remarks'].includes('') ? null : null}
                      <td class="py-1 pr-1"><input value={ch.zone} onInput={e => setChannel(idx,'zone',e.target.value)} class="w-12 rounded border border-gray-200 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      <td class="py-1 pr-1"><input value={ch.channel_number} onInput={e => setChannel(idx,'channel_number',e.target.value)} class="w-10 rounded border border-gray-200 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      <td class="py-1 pr-1">
                        <select value={ch.function} onChange={e => setChannel(idx,'function',e.target.value)}
                          class="rounded border border-gray-200 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">—</option>
                          {channelFunctions.map(fn => <option key={fn} value={fn}>{fn}</option>)}
                        </select>
                      </td>
                      <td class="py-1 pr-1"><input value={ch.channel_name} onInput={e => setChannel(idx,'channel_name',e.target.value)} class="w-24 rounded border border-gray-200 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      <td class="py-1 pr-1"><input value={ch.assignment} onInput={e => setChannel(idx,'assignment',e.target.value)} class="w-20 rounded border border-gray-200 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      <td class="py-1 pr-1"><input value={ch.rx_freq} onInput={e => setChannel(idx,'rx_freq',e.target.value)} class="w-16 rounded border border-gray-200 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      <td class="py-1 pr-1"><input value={ch.rx_tone} onInput={e => setChannel(idx,'rx_tone',e.target.value)} class="w-16 rounded border border-gray-200 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      <td class="py-1 pr-1"><input value={ch.tx_freq} onInput={e => setChannel(idx,'tx_freq',e.target.value)} class="w-16 rounded border border-gray-200 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      <td class="py-1 pr-1"><input value={ch.tx_tone} onInput={e => setChannel(idx,'tx_tone',e.target.value)} class="w-16 rounded border border-gray-200 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      <td class="py-1 pr-1">
                        <select value={ch.mode} onChange={e => setChannel(idx,'mode',e.target.value)}
                          class="rounded border border-gray-200 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500">
                          {MODES.map(m => <option key={m} value={m}>{m || '—'}</option>)}
                        </select>
                      </td>
                      <td class="py-1 pr-1"><input value={ch.remarks} onInput={e => setChannel(idx,'remarks',e.target.value)} class="w-28 rounded border border-gray-200 px-1 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      <td class="py-1">
                        <button type="button" onClick={() => removeChannel(idx)} class="text-red-500 hover:text-red-700">×</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div class="flex items-center justify-between">
          <div class="flex gap-3">
            <button type="submit" disabled={saving}
              class="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Saving…' : 'Save'}
            </button>
            {!isNew && (
              <a href={`/api/forms/ics205/${id}/pdf`} target="_blank"
                class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                Export PDF
              </a>
            )}
          </div>
          <a href="/forms/ics205" class="text-sm text-gray-500 hover:text-gray-700">Cancel</a>
        </div>
      </form>
    </AppLayout>
  );
}
