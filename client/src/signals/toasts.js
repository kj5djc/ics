import { signal } from '@preact/signals';

export const toasts = signal([]);

let nextId = 0;

export function addToast(message, type = 'info', duration = 4000) {
  const id = ++nextId;
  toasts.value = [...toasts.value, { id, message, type }];
  setTimeout(() => {
    toasts.value = toasts.value.filter(t => t.id !== id);
  }, duration);
}

export function removeToast(id) {
  toasts.value = toasts.value.filter(t => t.id !== id);
}
