export function AuthLayout({ children }) {
  return (
    <div class="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div class="w-full max-w-sm">
        <div class="text-center mb-8">
          <h1 class="text-2xl font-bold text-gray-900">ICS Forms</h1>
          <p class="text-sm text-gray-500 mt-1">Incident Command System</p>
        </div>
        <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          {children}
        </div>
      </div>
    </div>
  );
}
