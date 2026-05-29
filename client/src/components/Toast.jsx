import { toasts, removeToast } from '../signals/toasts';

const TYPE_CLASSES = {
  info:    'bg-blue-600',
  success: 'bg-green-600',
  error:   'bg-red-600',
  warning: 'bg-yellow-500',
};

export function ToastContainer() {
  return (
    <div class="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.value.map(t => (
        <div
          key={t.id}
          class={`flex items-center gap-3 rounded-lg px-4 py-3 text-white shadow-lg ${TYPE_CLASSES[t.type] || TYPE_CLASSES.info}`}
        >
          <span class="text-sm">{t.message}</span>
          <button
            onClick={() => removeToast(t.id)}
            class="ml-auto text-white/80 hover:text-white"
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
