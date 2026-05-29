import Router, { route } from 'preact-router';
import { useEffect } from 'preact/hooks';
import { authUser, authLoading, isAuthenticated, loadCurrentUser } from './signals/auth';
import { ToastContainer } from './components/Toast';
import { getRoutes } from './forms/index';

import { Login } from './auth/Login';
import { Register } from './auth/Register';
import { ForgotPassword } from './auth/ForgotPassword';
import { ResetPassword } from './auth/ResetPassword';
import { VerifyEmail } from './auth/VerifyEmail';
import { Dashboard } from './pages/Dashboard';
import { Account } from './pages/Account';
import { NotFound } from './pages/NotFound';

const PUBLIC_PATHS = new Set(['/login', '/register', '/forgot-password', '/reset-password', '/verify-email']);

function RootRedirect() {
  useEffect(() => {
    route(isAuthenticated.value ? '/dashboard' : '/login', true);
  }, []);
  return null;
}

// Route wrapper — passes all preact-router props (incl. params) through to Component
function Guard({ component: Component, path, ...rest }) {
  const loading = authLoading.value;
  const authed = isAuthenticated.value;

  if (loading) return null;

  const isPublic = PUBLIC_PATHS.has(path) || [...PUBLIC_PATHS].some(p => path?.startsWith(p + '?'));
  if (!authed && !isPublic) { route('/login', true); return null; }
  if (authed && isPublic) { route('/dashboard', true); return null; }

  return <Component path={path} {...rest} />;
}

export function App() {
  useEffect(() => { loadCurrentUser(); }, []);

  if (authLoading.value) {
    return (
      <div class="min-h-screen flex items-center justify-center">
        <p class="text-sm text-gray-400">Loading…</p>
      </div>
    );
  }

  const formRoutes = getRoutes();

  return (
    <div>
      <Router>
        <RootRedirect path="/" />
        <Guard path="/login"            component={Login} />
        <Guard path="/register"         component={Register} />
        <Guard path="/forgot-password"  component={ForgotPassword} />
        <Guard path="/reset-password"   component={ResetPassword} />
        <Guard path="/verify-email"     component={VerifyEmail} />
        <Guard path="/dashboard"        component={Dashboard} />
        <Guard path="/account"          component={Account} />
        {formRoutes.map(({ path, component }) => (
          <Guard key={path} path={path} component={component} />
        ))}
        <NotFound default />
      </Router>
      <ToastContainer />
    </div>
  );
}
