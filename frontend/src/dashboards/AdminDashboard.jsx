import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  Users,
  IndianRupee,
  GraduationCap,
  ShieldCheck,
  UserCircle,
  Search,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Plus,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  StatCard,
} from '../components/ui.jsx';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', icon: UserCircle },
  { id: 'admissions', label: 'Admissions', icon: FileText },
  { id: 'academic', label: 'Academic Setup', icon: BookOpen },
  { id: 'people', label: 'Students & Faculty', icon: Users },
  { id: 'finance', label: 'Fees & Finance', icon: IndianRupee },
  { id: 'exams', label: 'Exams & Results', icon: GraduationCap },
  { id: 'audit', label: 'Roles & Audit', icon: ShieldCheck },
];

const STATUS_BADGE = {
  APPROVED: { tone: 'green', label: 'Approved' },
  ENROLLED: { tone: 'green', label: 'Enrolled' },
  PAID: { tone: 'green', label: 'Paid' },
  PASS: { tone: 'green', label: 'Pass' },
  ACTIVE: { tone: 'green', label: 'Active' },
  SHORTLISTED: { tone: 'amber', label: 'Shortlisted' },
  UNDER_REVIEW: { tone: 'amber', label: 'Under Review' },
  PARTIAL: { tone: 'amber', label: 'Partial' },
  PENDING: { tone: 'amber', label: 'Pending' },
  SUBMITTED: { tone: 'neutral', label: 'Submitted' },
  REJECTED: { tone: 'red', label: 'Rejected' },
  OVERDUE: { tone: 'red', label: 'Overdue' },
  FAIL: { tone: 'red', label: 'Fail' },
};

const PAGE_SIZE = 5;

function DataTable({ columns, rows, emptyTitle, emptyDesc }) {
  if (!rows || rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDesc} />;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-border bg-canvas">
            {columns.map((col) => (
              <th
                key={col.key}
                className="py-3 px-6 text-xs font-semibold text-muted uppercase tracking-wider whitespace-nowrap"
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, idx) => (
            <tr key={row.id || idx} className="hover:bg-canvas transition-colors duration-150">
              {columns.map((col) => (
                <td key={col.key} className="py-3.5 px-6 text-sm text-ink">
                  {col.render ? col.render(row) : row[col.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminDashboard({
  user,
  summary,
  courses = [],
  applications = [],
  loading = false,
  error = '',
  onRetry,
  onLogout,
  onOpenPublic,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  // Live module state loaded per tab
  const [tabLoading, setTabLoading] = useState(false);
  const [tabError, setTabError] = useState('');
  const [departments, setDepartments] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [feeStructures, setFeeStructures] = useState([]);
  const [fees, setFees] = useState([]);
  const [examinations, setExaminations] = useState([]);
  const [results, setResults] = useState([]);
  const [roles, setRoles] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [usersList, setUsersList] = useState([]);

  // New Admission Application form state
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [applyCourseId, setApplyCourseId] = useState('');
  const [applyYearId, setApplyYearId] = useState('');
  const [applyDob, setApplyDob] = useState('');
  const [applySchool, setApplySchool] = useState('');
  const [applyScore, setApplyScore] = useState('');
  const [applyMsg, setApplyMsg] = useState('');
  const [applyErr, setApplyErr] = useState('');

  const perms = useMemo(() => new Set(user?.permissions || []), [user]);
  const isSuper = user?.role?.name === 'SUPER_ADMIN';
  const can = (p) => isSuper || perms.has(p);

  useEffect(() => {
    loadTabData(activeTab);
  }, [activeTab]);

  async function loadTabData(tab) {
    setTabLoading(true);
    setTabError('');
    try {
      if (tab === 'overview' || tab === 'academic' || tab === 'admissions') {
        const [deptsRes, yrsRes, subjRes] = await Promise.all([
          apiRequest('/academic/departments?limit=50').catch(() => ({ data: [] })),
          apiRequest('/academic/academic-years?limit=20').catch(() => ({ data: [] })),
          apiRequest('/academic/subjects?limit=50').catch(() => ({ data: [] })),
        ]);
        setDepartments(deptsRes.data || []);
        setAcademicYears(yrsRes.data || []);
        setSubjects(subjRes.data || []);
        if (!applyCourseId && courses[0]?.id) setApplyCourseId(courses[0].id);
        if (!applyYearId && yrsRes.data?.[0]?.id) setApplyYearId(yrsRes.data[0].id);
      }
      if (tab === 'people') {
        const [stuRes, facRes] = await Promise.all([
          apiRequest('/students?limit=50').catch(() => ({ data: [] })),
          apiRequest('/faculty?limit=50').catch(() => ({ data: [] })),
        ]);
        setStudents(stuRes.data || []);
        setFaculty(facRes.data || []);
      }
      if (tab === 'finance') {
        const [fsRes, fRes] = await Promise.all([
          apiRequest('/finance/fee-structures?limit=50').catch(() => ({ data: [] })),
          apiRequest('/finance/fees?limit=50').catch(() => ({ data: [] })),
        ]);
        setFeeStructures(fsRes.data || []);
        setFees(fRes.data || []);
      }
      if (tab === 'exams') {
        const [exRes, resRes] = await Promise.all([
          apiRequest('/exams/examinations?limit=50').catch(() => ({ data: [] })),
          apiRequest('/exams/results?limit=50').catch(() => ({ data: [] })),
        ]);
        setExaminations(exRes.data || []);
        setResults(resRes.data || []);
      }
      if (tab === 'audit') {
        const [rolesRes, logsRes, usrRes] = await Promise.all([
          apiRequest('/roles').catch(() => ({ data: [] })),
          apiRequest('/audit-logs?limit=25').catch(() => ({ data: [] })),
          apiRequest('/users?limit=25').catch(() => ({ data: [] })),
        ]);
        setRoles(rolesRes.data || []);
        setAuditLogs(logsRes.data || []);
        setUsersList(usrRes.data || []);
      }
    } catch (err) {
      setTabError(err.message || 'Unable to load module data');
    } finally {
      setTabLoading(false);
    }
  }

  async function handleSubmitApplication(e) {
    e.preventDefault();
    setApplyErr('');
    setApplyMsg('');
    try {
      const res = await apiRequest('/admissions', {
        method: 'POST',
        body: JSON.stringify({
          courseId: applyCourseId || courses[0]?.id,
          academicYearId: applyYearId || academicYears[0]?.id,
          dateOfBirth: applyDob,
          previousSchool: applySchool || undefined,
          percentageScore: applyScore ? Number(applyScore) : undefined,
        }),
      });
      setApplyMsg(`Application ${res.data.applicationNo} submitted.`);
      setShowApplyForm(false);
      onRetry?.();
    } catch (err) {
      setApplyErr(err.message);
    }
  }

  async function handleApplicationAction(id, action) {
    try {
      if (action === 'APPROVE') {
        await apiRequest(`/admissions/${id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'APPROVED' }),
        });
      } else if (action === 'ENROLL') {
        await apiRequest(`/admissions/${id}/enroll`, {
          method: 'POST',
          body: JSON.stringify({}),
        });
      }
      onRetry?.();
    } catch (err) {
      setTabError(err.message);
    }
  }

  const normalizedApps = useMemo(
    () =>
      applications.map((a) => ({
        rawId: a.id,
        id: a.applicationNo || a.id,
        applicant: a.user?.fullName || user?.fullName || 'Applicant',
        email: a.user?.email || user?.email || '',
        program: a.course?.code || a.course?.name || '—',
        score: a.percentageScore != null ? `${a.percentageScore}%` : '—',
        submitted: a.createdAt ? new Date(a.createdAt).toISOString().slice(0, 10) : '—',
        status: a.status || 'SUBMITTED',
      })),
    [applications, user]
  );

  const filteredApplications = useMemo(() => {
    const q = search.trim().toLowerCase();
    return normalizedApps.filter((row) => {
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.id.toLowerCase().includes(q) ||
        row.applicant.toLowerCase().includes(q) ||
        row.program.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q)
      );
    });
  }, [normalizedApps, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredApplications.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredApplications.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const chartData = useMemo(() => {
    if (departments.length === 0) return [];
    return departments.map((d) => ({
      department: d.code,
      courses: courses.filter((c) => c.departmentId === d.id || c.department?.id === d.id).length,
    }));
  }, [departments, courses]);

  const stats = {
    students: summary?.students ?? 0,
    pending: summary?.admissions?.pending ?? applications.filter((a) => a.status === 'SUBMITTED' || a.status === 'UNDER_REVIEW').length,
    faculty: summary?.faculty ?? 0,
    departments: summary?.departments ?? departments.length,
    libraryBooks: summary?.libraryBooks ?? 0,
    activePlacements: summary?.activePlacements ?? 0,
    users: summary?.users ?? 0,
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-surface border-r border-border flex flex-col transition-transform duration-150 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-6 border-b border-border flex items-center justify-between">
          <div>
            <p className="font-serif text-base font-semibold text-ink">Deccan ERP</p>
            <p className="text-xs text-muted">{user?.role?.name || 'PORTAL'}</p>
          </div>
          <button
            type="button"
            className="lg:hidden p-1.5 rounded-lg border border-border text-muted hover:text-ink"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Dashboard navigation">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-accent text-white'
                    : 'text-muted hover:bg-canvas hover:text-ink'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border space-y-2">
          <button
            type="button"
            onClick={onOpenPublic}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-muted hover:bg-canvas hover:text-ink transition-colors duration-150"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            <span>Public Website</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-muted hover:bg-canvas hover:text-ink transition-colors duration-150"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-surface border-b border-border px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-border text-ink hover:bg-canvas"
              aria-label="Open sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search applicants, IDs, or programs..."
                className="w-full bg-canvas border border-border rounded-lg pl-9 pr-3 py-1.5 text-sm text-ink placeholder:text-muted focus:bg-surface focus:border-accent focus-visible:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="flex items-center gap-3 shrink-0 text-left hover:opacity-90"
          >
            <div className="text-right hidden sm:block leading-tight">
              <p className="text-sm font-medium text-ink">{user?.fullName}</p>
              <p className="text-xs text-muted">{user?.role?.name}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-accent text-white flex items-center justify-center text-sm font-semibold">
              {(user?.fullName || 'U').charAt(0).toUpperCase()}
            </div>
          </button>
        </header>

        <main className="p-6 max-w-7xl w-full mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-3xl font-semibold text-ink tracking-tight">
                {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label || 'Overview'}
              </h1>
              <p className="text-sm text-muted mt-1">
                Live data from Supabase &middot; {user?.email}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {can('admissions:apply') && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setActiveTab('admissions');
                    setShowApplyForm(true);
                  }}
                >
                  <Plus className="w-4 h-4" />
                  New Application
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={onOpenPublic}>
                Public Site
              </Button>
            </div>
          </div>

          {error && (
            <Card>
              <ErrorState message={error} onRetry={onRetry} />
            </Card>
          )}

          {loading ? (
            <Card>
              <LoadingState message="Loading workspace..." />
            </Card>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard label="Students Enrolled" value={stats.students} hint={`Across ${stats.departments} department(s)`} />
                    <StatCard
                      label="Applications"
                      value={applications.length}
                      hint={`${stats.pending} awaiting review`}
                      statusTone={stats.pending > 0 ? 'amber' : 'neutral'}
                    />
                    <StatCard label="Faculty Members" value={stats.faculty} hint="Active faculty records" statusTone="green" />
                    <StatCard label="Courses Offered" value={courses.length} hint="Active degree programs" />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <Card className="lg:col-span-8 p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                        <div>
                          <h2 className="text-base font-semibold text-ink">Courses by Department</h2>
                          <p className="text-sm text-muted">Live catalog count from Supabase</p>
                        </div>
                        <Badge tone="neutral">{departments.length} Departments</Badge>
                      </div>
                      <div className="h-64 w-full">
                        {chartData.length === 0 ? (
                          <EmptyState title="No department data" description="Departments from Supabase will chart here." />
                        ) : (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                              <XAxis dataKey="department" tick={{ fill: '#57534E', fontSize: 12 }} axisLine={{ stroke: '#E7E5E4' }} tickLine={false} />
                              <YAxis allowDecimals={false} tick={{ fill: '#57534E', fontSize: 12 }} axisLine={false} tickLine={false} />
                              <Tooltip
                                cursor={{ fill: '#FAFAF9' }}
                                contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E7E5E4', borderRadius: '8px', boxShadow: 'none', fontSize: '13px' }}
                              />
                              <Bar dataKey="courses" fill="#1E3A8A" radius={[4, 4, 0, 0]} maxBarSize={48} />
                            </BarChart>
                          </ResponsiveContainer>
                        )}
                      </div>
                    </Card>

                    <Card className="lg:col-span-4 p-6 flex flex-col">
                      <h2 className="text-base font-semibold text-ink">Account &amp; Campus Summary</h2>
                      <p className="text-sm text-muted mt-0.5 mb-4">Live Supabase totals</p>
                      <div className="divide-y divide-border flex-1">
                        {[
                          { label: 'Signed-in role', value: user?.role?.name || '—', tone: 'neutral' },
                          { label: 'Permissions', value: String(user?.permissions?.length ?? 0), tone: 'green' },
                          { label: 'Registered users', value: String(stats.users || '—'), tone: 'neutral' },
                          { label: 'Library books', value: String(stats.libraryBooks), tone: 'neutral' },
                          { label: 'Active placements', value: String(stats.activePlacements), tone: 'green' },
                        ].map((row) => (
                          <div key={row.label} className="py-3 flex items-center justify-between gap-2 text-sm">
                            <span className="text-muted">{row.label}</span>
                            <Badge tone={row.tone}>{row.value}</Badge>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>
                </>
              )}

              {/* MY PROFILE TAB */}
              {activeTab === 'profile' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <Card className="lg:col-span-6 p-6 space-y-4">
                    <h2 className="text-base font-semibold text-ink">User Account Details</h2>
                    <div className="divide-y divide-border text-sm">
                      {[
                        ['Full Name', user?.fullName],
                        ['Email', user?.email],
                        ['Phone', user?.phone || 'Not provided'],
                        ['Role', user?.role?.name],
                        ['Account Status', user?.isActive ? 'Active' : 'Inactive'],
                        ['Email Verified', user?.isEmailVerified ? 'Yes' : 'Pending'],
                        ['DPDP Consent Version', user?.consentVersion || '1.0'],
                        ['Consent Accepted', user?.consentAcceptedAt ? new Date(user.consentAcceptedAt).toLocaleString() : '—'],
                      ].map(([k, v]) => (
                        <div key={k} className="py-3 flex items-center justify-between gap-4">
                          <span className="text-muted">{k}</span>
                          <span className="font-medium text-ink text-right">{v}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                  <Card className="lg:col-span-6 p-6 space-y-4">
                    <h2 className="text-base font-semibold text-ink">Assigned Permissions ({user?.permissions?.length || 0})</h2>
                    <div className="flex flex-wrap gap-2">
                      {(user?.permissions || []).map((p) => (
                        <Badge key={p} tone="neutral">{p}</Badge>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {/* ADMISSIONS TAB (also shown at bottom of Overview) */}
              {(activeTab === 'admissions' || activeTab === 'overview') && (
                <>
                  {activeTab === 'admissions' && showApplyForm && (
                    <Card className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-semibold text-ink">Submit Admission Application</h2>
                        <Button size="sm" variant="ghost" onClick={() => setShowApplyForm(false)}>Cancel</Button>
                      </div>
                      {applyErr && <div className="mb-4 p-3 rounded-lg bg-status-red-bg text-status-red text-sm">{applyErr}</div>}
                      {applyMsg && <div className="mb-4 p-3 rounded-lg bg-status-green-bg text-status-green text-sm">{applyMsg}</div>}
                      <form onSubmit={handleSubmitApplication} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="block text-sm font-medium text-ink">Course</label>
                          <select
                            required
                            value={applyCourseId}
                            onChange={(e) => setApplyCourseId(e.target.value)}
                            className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-ink"
                          >
                            {courses.map((c) => (
                              <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-sm font-medium text-ink">Academic Year</label>
                          <select
                            required
                            value={applyYearId}
                            onChange={(e) => setApplyYearId(e.target.value)}
                            className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-ink"
                          >
                            {academicYears.map((y) => (
                              <option key={y.id} value={y.id}>{y.label}</option>
                            ))}
                          </select>
                        </div>
                        <Input label="Date of Birth" type="date" required value={applyDob} onChange={(e) => setApplyDob(e.target.value)} />
                        <Input label="Previous School / College" value={applySchool} onChange={(e) => setApplySchool(e.target.value)} placeholder="St. Xavier's Junior College" />
                        <Input label="Percentage Score" type="number" step="0.1" min="0" max="100" value={applyScore} onChange={(e) => setApplyScore(e.target.value)} placeholder="92.5" />
                        <div className="flex items-end">
                          <Button type="submit" variant="primary" className="w-full">Submit Application</Button>
                        </div>
                      </form>
                    </Card>
                  )}

                  <Card>
                    <div className="p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-base font-semibold text-ink">Admission Applications</h2>
                        <p className="text-sm text-muted">{filteredApplications.length} record(s) in Supabase</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label htmlFor="status-filter" className="text-sm text-muted">Status</label>
                        <select
                          id="status-filter"
                          value={statusFilter}
                          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                          className="bg-surface border border-border rounded-lg px-3 py-1.5 text-sm text-ink"
                        >
                          <option value="ALL">All statuses</option>
                          <option value="SUBMITTED">Submitted</option>
                          <option value="UNDER_REVIEW">Under Review</option>
                          <option value="SHORTLISTED">Shortlisted</option>
                          <option value="APPROVED">Approved</option>
                          <option value="ENROLLED">Enrolled</option>
                          <option value="REJECTED">Rejected</option>
                        </select>
                      </div>
                    </div>

                    <DataTable
                      emptyTitle="No admission applications yet"
                      emptyDesc="Click New Application or register an applicant to create records in Supabase."
                      columns={[
                        { key: 'id', label: 'Application No', render: (r) => <span className="font-medium text-accent">{r.id}</span> },
                        {
                          key: 'applicant',
                          label: 'Applicant',
                          render: (r) => (
                            <div>
                              <p className="font-medium text-ink">{r.applicant}</p>
                              <p className="text-xs text-muted">{r.email}</p>
                            </div>
                          ),
                        },
                        { key: 'program', label: 'Program' },
                        { key: 'score', label: 'Score' },
                        { key: 'submitted', label: 'Submitted' },
                        {
                          key: 'status',
                          label: 'Status',
                          render: (r) => {
                            const b = STATUS_BADGE[r.status] || { tone: 'neutral', label: r.status };
                            return <Badge tone={b.tone}>{b.label}</Badge>;
                          },
                        },
                        ...(can('admissions:manage')
                          ? [
                              {
                                key: 'actions',
                                label: 'Actions',
                                render: (r) => (
                                  <div className="flex items-center gap-2">
                                    {r.status !== 'APPROVED' && r.status !== 'ENROLLED' && (
                                      <Button size="sm" variant="secondary" onClick={() => handleApplicationAction(r.rawId, 'APPROVE')}>
                                        Approve
                                      </Button>
                                    )}
                                    {r.status === 'APPROVED' && (
                                      <Button size="sm" variant="primary" onClick={() => handleApplicationAction(r.rawId, 'ENROLL')}>
                                        Enroll
                                      </Button>
                                    )}
                                  </div>
                                ),
                              },
                            ]
                          : []),
                      ]}
                      rows={pageRows}
                    />

                    <div className="px-6 py-4 border-t border-border flex items-center justify-between gap-4 text-sm text-muted">
                      <span>Page {currentPage} of {totalPages}</span>
                      <div className="flex items-center gap-2">
                        <Button variant="secondary" size="sm" disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                          <ChevronLeft className="w-4 h-4" /> Prev
                        </Button>
                        <Button variant="secondary" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                          Next <ChevronRight className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                </>
              )}

              {/* ACADEMIC SETUP TAB */}
              {activeTab === 'academic' && (
                <div className="space-y-6">
                  {tabLoading ? (
                    <Card><LoadingState /></Card>
                  ) : (
                    <>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Departments ({departments.length})</h2></div>
                        <DataTable
                          emptyTitle="No departments"
                          emptyDesc="Seed departments in Supabase to view them here."
                          columns={[
                            { key: 'code', label: 'Code', render: (r) => <span className="font-medium text-accent">{r.code}</span> },
                            { key: 'name', label: 'Name' },
                            { key: 'description', label: 'Description' },
                            { key: 'isActive', label: 'Status', render: (r) => <Badge tone={r.isActive ? 'green' : 'neutral'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
                          ]}
                          rows={departments}
                        />
                      </Card>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Courses ({courses.length})</h2></div>
                        <DataTable
                          emptyTitle="No courses"
                          emptyDesc="Courses from Supabase will appear here."
                          columns={[
                            { key: 'code', label: 'Code', render: (r) => <span className="font-medium text-accent">{r.code}</span> },
                            { key: 'name', label: 'Course' },
                            { key: 'degreeType', label: 'Degree' },
                            { key: 'durationYears', label: 'Duration', render: (r) => `${r.durationYears} yrs` },
                            { key: 'intakeCapacity', label: 'Intake' },
                          ]}
                          rows={courses}
                        />
                      </Card>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Subjects ({subjects.length})</h2></div>
                        <DataTable
                          emptyTitle="No subjects"
                          emptyDesc="Subjects from Supabase will appear here."
                          columns={[
                            { key: 'code', label: 'Code', render: (r) => <span className="font-medium text-accent">{r.code}</span> },
                            { key: 'name', label: 'Subject' },
                            { key: 'credits', label: 'Credits' },
                          ]}
                          rows={subjects}
                        />
                      </Card>
                    </>
                  )}
                </div>
              )}

              {/* STUDENTS & FACULTY TAB */}
              {activeTab === 'people' && (
                <div className="space-y-6">
                  {tabLoading ? (
                    <Card><LoadingState /></Card>
                  ) : (
                    <>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Students ({students.length})</h2></div>
                        <DataTable
                          emptyTitle="No enrolled students yet"
                          emptyDesc="Approve and enroll an admission application to create a student record."
                          columns={[
                            { key: 'rollNo', label: 'Roll No', render: (r) => <span className="font-medium text-accent">{r.rollNo}</span> },
                            { key: 'name', label: 'Name', render: (r) => r.user?.fullName || '—' },
                            { key: 'email', label: 'Email', render: (r) => r.user?.email || '—' },
                            { key: 'course', label: 'Course', render: (r) => r.course?.code || '—' },
                            { key: 'status', label: 'Status', render: (r) => <Badge tone="green">{r.status}</Badge> },
                          ]}
                          rows={students}
                        />
                      </Card>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Faculty ({faculty.length})</h2></div>
                        <DataTable
                          emptyTitle="No faculty profiles yet"
                          emptyDesc="Faculty records linked to user accounts will appear here."
                          columns={[
                            { key: 'employeeCode', label: 'Employee Code', render: (r) => <span className="font-medium text-accent">{r.employeeCode}</span> },
                            { key: 'name', label: 'Name', render: (r) => r.user?.fullName || '—' },
                            { key: 'designation', label: 'Designation' },
                            { key: 'department', label: 'Department', render: (r) => r.department?.code || '—' },
                          ]}
                          rows={faculty}
                        />
                      </Card>
                    </>
                  )}
                </div>
              )}

              {/* FEES & FINANCE TAB */}
              {activeTab === 'finance' && (
                <div className="space-y-6">
                  {tabLoading ? (
                    <Card><LoadingState /></Card>
                  ) : (
                    <>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Fee Structures ({feeStructures.length})</h2></div>
                        <DataTable
                          emptyTitle="No fee structures"
                          emptyDesc="Fee structures created in Supabase will appear here."
                          columns={[
                            { key: 'name', label: 'Name' },
                            { key: 'course', label: 'Course', render: (r) => r.course?.code || '—' },
                            { key: 'amount', label: 'Amount', render: (r) => `INR ${r.amount}` },
                          ]}
                          rows={feeStructures}
                        />
                      </Card>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Student Fees ({fees.length})</h2></div>
                        <DataTable
                          emptyTitle="No fee invoices"
                          emptyDesc="Student fee bills will appear here."
                          columns={[
                            { key: 'student', label: 'Roll No', render: (r) => r.student?.rollNo || '—' },
                            { key: 'netAmount', label: 'Net Amount', render: (r) => `INR ${r.netAmount}` },
                            { key: 'paidAmount', label: 'Paid', render: (r) => `INR ${r.paidAmount}` },
                            { key: 'status', label: 'Status', render: (r) => <Badge tone={STATUS_BADGE[r.status]?.tone || 'neutral'}>{r.status}</Badge> },
                          ]}
                          rows={fees}
                        />
                      </Card>
                    </>
                  )}
                </div>
              )}

              {/* EXAMS & RESULTS TAB */}
              {activeTab === 'exams' && (
                <div className="space-y-6">
                  {tabLoading ? (
                    <Card><LoadingState /></Card>
                  ) : (
                    <>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Examinations ({examinations.length})</h2></div>
                        <DataTable
                          emptyTitle="No examinations scheduled"
                          emptyDesc="Scheduled examinations from Supabase will appear here."
                          columns={[
                            { key: 'name', label: 'Examination' },
                            { key: 'status', label: 'Status', render: (r) => <Badge tone="neutral">{r.status}</Badge> },
                            { key: 'startDate', label: 'Start Date', render: (r) => (r.startDate ? new Date(r.startDate).toLocaleDateString() : '—') },
                          ]}
                          rows={examinations}
                        />
                      </Card>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Published Results ({results.length})</h2></div>
                        <DataTable
                          emptyTitle="No results published yet"
                          emptyDesc="Student semester results will appear here."
                          columns={[
                            { key: 'student', label: 'Roll No', render: (r) => r.student?.rollNo || '—' },
                            { key: 'sgpa', label: 'SGPA' },
                            { key: 'status', label: 'Status', render: (r) => <Badge tone={STATUS_BADGE[r.status]?.tone || 'neutral'}>{r.status}</Badge> },
                          ]}
                          rows={results}
                        />
                      </Card>
                    </>
                  )}
                </div>
              )}

              {/* ROLES & AUDIT TAB */}
              {activeTab === 'audit' && (
                <div className="space-y-6">
                  {tabError && <Card className="p-4 text-sm text-status-red">{tabError}</Card>}
                  {tabLoading ? (
                    <Card><LoadingState /></Card>
                  ) : (
                    <>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Users ({usersList.length})</h2></div>
                        <DataTable
                          emptyTitle="No users visible"
                          emptyDesc="Sign in with users:read permission to view accounts."
                          columns={[
                            { key: 'fullName', label: 'Name' },
                            { key: 'email', label: 'Email' },
                            { key: 'role', label: 'Role', render: (r) => <Badge tone="neutral">{r.role?.name || '—'}</Badge> },
                            { key: 'isActive', label: 'Status', render: (r) => <Badge tone={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
                          ]}
                          rows={usersList}
                        />
                      </Card>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Roles ({roles.length})</h2></div>
                        <DataTable
                          emptyTitle="No roles visible"
                          emptyDesc="Sign in with roles:read permission to inspect RBAC roles."
                          columns={[
                            { key: 'name', label: 'Role', render: (r) => <span className="font-medium text-accent">{r.name}</span> },
                            { key: 'description', label: 'Description' },
                            { key: 'userCount', label: 'Users' },
                            { key: 'permissions', label: 'Permissions', render: (r) => r.permissions?.length ?? 0 },
                          ]}
                          rows={roles}
                        />
                      </Card>
                      <Card>
                        <div className="p-6 border-b border-border"><h2 className="text-base font-semibold text-ink">Recent Audit Logs ({auditLogs.length})</h2></div>
                        <DataTable
                          emptyTitle="No audit logs visible"
                          emptyDesc="Sign in with audit:read permission to inspect the audit trail."
                          columns={[
                            { key: 'action', label: 'Action', render: (r) => <span className="font-medium text-ink">{r.action}</span> },
                            { key: 'entityType', label: 'Entity' },
                            { key: 'actor', label: 'Actor', render: (r) => r.actor?.email || 'System' },
                            { key: 'statusCode', label: 'HTTP' },
                            { key: 'createdAt', label: 'Time', render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString() : '—') },
                          ]}
                          rows={auditLogs}
                        />
                      </Card>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
