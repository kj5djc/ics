import { AppLayout } from '../layouts/AppLayout';

export function NotFound() {
  return (
    <AppLayout>
      <div class="text-center py-20">
        <h1 class="text-4xl font-bold text-gray-900 mb-2">404</h1>
        <p class="text-gray-500 mb-6">Page not found.</p>
        <a href="/dashboard" class="text-sm text-blue-600 hover:underline">Back to dashboard</a>
      </div>
    </AppLayout>
  );
}
