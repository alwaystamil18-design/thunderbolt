import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { apiRequest, getAccessToken, setAccessToken } from './services/api.js';
import PublicHome from './pages/PublicHome.jsx';
import AdminDashboard from './dashboards/AdminDashboard.jsx';
import { Button, Card, Input } from './components/ui.jsx';

export default function App() {
  const [view, setView] = useState('home'); // home | login | register | dashboard
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [events, setEvents] = useState([]);
  const [summary, setSummary] = useState(null);
  const [applications, setApplications] = useState([]);
  const [dashLoading, setDashLoading] = useState(false);
  const [dashError, setDashError] = useState('');

  // Auth form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest('/academic/courses?limit=20')
      .then((res) => setCourses(res.data || []))
      .catch(() => setCourses([]));

    apiRequest('/cms/events?limit=10')
      .then((res) => setEvents(res.data || []))
      .catch(() => setEvents([]));

    if (getAccessToken()) {
      apiRequest('/auth/me')
        .then((res) => {
          setUser(res.data.user);
          setView('dashboard');
          loadDashboardData();
        })
        .catch(() => setAccessToken(null));
    }
  }, []);

  async function loadDashboardData() {
    setDashLoading(true);
    setDashError('');
    try {
      const [sumRes, appRes, myAppRes] = await Promise.all([
        apiRequest('/analytics/summary').catch(() => null),
        apiRequest('/admissions').catch(() => null),
        apiRequest('/admissions/my').catch(() => null),
      ]);
      setSummary(sumRes?.data || null);
      const list = appRes?.data || myAppRes?.data || [];
      setApplications(list);
    } catch (err) {
      setSummary(null);
      setApplications([]);
      setDashError(err.message || 'Failed to load data from Supabase.');
    } finally {
      setDashLoading(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
      setView('dashboard');
      loadDashboardData();
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          phone: phone.trim() || undefined,
          consentAccepted,
        }),
      });
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
      setView('dashboard');
      loadDashboardData();
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout failure when offline
    }
    setAccessToken(null);
    setUser(null);
    setSummary(null);
    setView('home');
  }

  if (view === 'home') {
    return (
      <PublicHome
        courses={courses}
        events={events}
        onNavigate={(next) => { setAuthError(''); setView(next); }}
      />
    );
  }

  if (view === 'dashboard' && user) {
    return (
      <AdminDashboard
        user={user}
        summary={summary}
        courses={courses}
        applications={applications}
        loading={dashLoading}
        error={dashError}
        onRetry={loadDashboardData}
        onLogout={handleLogout}
        onOpenPublic={() => setView('home')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center px-6 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <button
          type="button"
          onClick={() => setView('home')}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Deccan Institute
        </button>

        <Card className="p-8">
          <div className="mb-6">
            <h1 className="font-serif text-3xl font-semibold text-ink">
              {view === 'login' ? 'Portal Sign In' : 'Applicant Registration'}
            </h1>
            <p className="text-sm text-muted mt-1">
              {view === 'login'
                ? 'Sign in with your college email to access the ERP.'
                : 'Public registration creates an applicant account for admissions.'}
            </p>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-lg bg-status-red-bg text-status-red text-sm">
              {authError}
            </div>
          )}

          {view === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                id="login-email"
                label="Email address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="superadmin@college.edu"
              />
              <Input
                id="login-password"
                label="Password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
              <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
                {submitting ? 'Signing in...' : 'Sign In'}
              </Button>
              <p className="text-sm text-muted text-center pt-2">
                New applicant?{' '}
                <button
                  type="button"
                  className="text-accent font-medium hover:underline"
                  onClick={() => { setAuthError(''); setView('register'); }}
                >
                  Create an account
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <Input
                id="reg-name"
                label="Full name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ananya Deshmukh"
              />
              <Input
                id="reg-email"
                label="Email address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ananya@example.com"
              />
              <Input
                id="reg-phone"
                label="Phone number (optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
              <Input
                id="reg-password"
                label="Password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower, digit & symbol"
              />
              <label className="flex items-start gap-2.5 text-sm text-muted cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-1 rounded border-border text-accent focus:ring-accent"
                />
                <span>
                  I consent to the processing of my personal data for admissions in accordance
                  with the DPDP Act 2023.
                </span>
              </label>
              <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
                {submitting ? 'Creating account...' : 'Apply Now'}
              </Button>
              <p className="text-sm text-muted text-center pt-2">
                Already registered?{' '}
                <button
                  type="button"
                  className="text-accent font-medium hover:underline"
                  onClick={() => { setAuthError(''); setView('login'); }}
                >
                  Sign in
                </button>
              </p>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
