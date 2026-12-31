import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import campusHero from '../assets/campus-hero.jpg';
import { Button, Card, EmptyState } from '../components/ui.jsx';
import { ADMISSION_STEPS, PLACEMENT_HIGHLIGHTS, RECRUITERS } from '../utils/sampleData.js';

const NAV_ITEMS = [
  { label: 'Courses', href: '#courses' },
  { label: 'Admissions', href: '#admissions' },
  { label: 'Placements', href: '#placements' },
  { label: 'Events', href: '#events' },
  { label: 'Contact', href: '#contact' },
];

export default function PublicHome({ courses = [], events = [], onNavigate }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [degreeFilter, setDegreeFilter] = useState('All');

  const allCourses = useMemo(
    () =>
      courses.map((c) => ({
        code: c.code,
        name: c.name,
        degree: c.degreeType,
        duration: `${c.durationYears} Years`,
        intake: c.intakeCapacity || 60,
        department: c.department?.name || 'Academic Department',
        summary: `Structured ${c.totalSemesters}-semester curriculum focused on foundational theory and applied practice.`,
      })),
    [courses]
  );

  const displayedCourses = useMemo(() => {
    if (degreeFilter === 'All') return allCourses;
    return allCourses.filter((c) =>
      c.degree.toLowerCase().startsWith(degreeFilter.toLowerCase())
    );
  }, [allCourses, degreeFilter]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Simple Sticky Navbar */}
      <header className="sticky top-0 z-30 bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="flex flex-col leading-tight focus-visible:outline-accent"
          >
            <span className="font-serif text-xl font-semibold text-ink tracking-tight">
              Deccan Institute
            </span>
            <span className="text-xs text-muted">of Technology &amp; Management</span>
          </a>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-muted hover:text-ink transition-colors duration-150"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="text-sm font-medium text-muted hover:text-ink transition-colors duration-150 px-2 py-1"
            >
              Portal Sign In
            </button>
            <Button variant="primary" onClick={() => onNavigate('register')}>
              Apply Now
            </Button>
          </div>

          <button
            type="button"
            aria-label="Toggle menu"
            className="md:hidden p-2 rounded-lg border border-border text-ink hover:bg-canvas"
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-surface px-6 py-4 space-y-3">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-medium text-ink py-1"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3 border-t border-border flex flex-col gap-2">
              <Button variant="secondary" onClick={() => onNavigate('login')}>
                Portal Sign In
              </Button>
              <Button variant="primary" onClick={() => onNavigate('register')}>
                Apply Now
              </Button>
            </div>
          </div>
        )}
      </header>

      <main id="top">
        {/* Flat Announcement Bar */}
        <div className="bg-accent text-white">
          <div className="max-w-7xl mx-auto px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="font-medium">
              2026–27 Admissions Open — Last date to submit Round 1 applications is 31 January 2027.
            </span>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="underline underline-offset-4 font-medium hover:opacity-90 transition-opacity duration-150"
            >
              Apply online
            </button>
          </div>
        </div>

        {/* Asymmetric Hero */}
        <section className="bg-surface border-b border-border">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-sm font-medium text-accent">
                Admissions Open &middot; Academic Year 2026–27
              </p>
              <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-ink tracking-tight">
                Rigorous education built for the next decade of builders and leaders.
              </h1>
              <p className="text-base text-muted max-w-xl">
                Deccan Institute brings together engineering, computing, and management under
                one unified campus—backed by mentored research, industry internships, and a
                transparent student portal.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button variant="primary" size="lg" onClick={() => onNavigate('register')}>
                  Start Application
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <a
                  href="#courses"
                  className="text-sm font-medium text-accent hover:underline py-2"
                >
                  Explore academic programs
                </a>
              </div>
              <div className="pt-6 border-t border-border grid grid-cols-3 gap-6 max-w-md">
                <div>
                  <p className="text-xl font-semibold text-ink">1,405</p>
                  <p className="text-sm text-muted">Enrolled students</p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-ink">94.2%</p>
                  <p className="text-sm text-muted">Placement rate</p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-ink">18:1</p>
                  <p className="text-sm text-muted">Student-faculty</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="border border-border rounded-lg overflow-hidden bg-canvas">
                <img
                  src={campusHero}
                  alt="Deccan Institute main academic courtyard in morning light"
                  className="w-full h-[320px] sm:h-[420px] object-cover block"
                />
              </div>
              <p className="text-sm text-muted mt-3">
                Main Academic Courtyard, Central Campus — Pune
              </p>
            </div>
          </div>
        </section>

        {/* Accreditation Strip */}
        <section className="bg-canvas border-b border-border">
          <div className="max-w-7xl mx-auto px-6 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Award, title: 'NAAC Accredited', sub: 'Grade A+ Institution' },
              { icon: ShieldCheck, title: 'AICTE Approved', sub: 'Engineering & MCA' },
              { icon: BookOpen, title: 'UGC Recognized', sub: 'Autonomous Curriculum' },
              { icon: CheckCircle2, title: 'ISO 9001:2015', sub: 'Quality Academic Standards' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface border border-border flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-accent" />
                  </div>
                  <div className="leading-tight">
                    <p className="text-sm font-semibold text-ink">{item.title}</p>
                    <p className="text-xs text-muted">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Courses — Asymmetric Editorial List */}
        <section id="courses" className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4 space-y-4">
              <p className="text-sm font-medium text-accent">Academic Programs</p>
              <h2 className="font-serif text-3xl font-semibold text-ink">
                Courses designed with industry and research depth.
              </h2>
              <p className="text-base text-muted">
                Every program follows a semester-based credit system with lab work, capstone
                projects, and continuous faculty mentoring.
              </p>

              {/* Flat Filter Tabs */}
              <div className="pt-2 flex flex-wrap gap-2" role="tablist" aria-label="Filter courses by degree">
                {['All', 'Undergraduate', 'Postgraduate'].map((tab) => {
                  const active = degreeFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDegreeFilter(tab)}
                      className={`px-3 py-1.5 text-sm font-medium rounded-lg border transition-colors duration-150 ${
                        active
                          ? 'bg-accent text-white border-accent'
                          : 'bg-surface text-muted border-border hover:text-ink'
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8 divide-y divide-border bg-surface border border-border rounded-lg">
              {displayedCourses.length === 0 ? (
                <EmptyState
                  title="No courses published yet"
                  description="Connect Supabase and run the seed script to display live academic programs."
                />
              ) : (
                displayedCourses.map((course) => (
                  <div
                    key={course.code}
                    className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-canvas transition-colors duration-150"
                  >
                    <div className="space-y-1.5 max-w-xl">
                      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
                        <span className="font-medium text-accent">{course.code}</span>
                        <span>&middot;</span>
                        <span>{course.degree}</span>
                        <span>&middot;</span>
                        <span>{course.duration}</span>
                      </div>
                      <h3 className="text-xl font-semibold text-ink">{course.name}</h3>
                      <p className="text-sm text-muted">{course.summary}</p>
                    </div>
                    <div className="sm:text-right shrink-0">
                      <p className="text-sm font-medium text-ink">{course.intake} seats</p>
                      <p className="text-sm text-muted">{course.department}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Admissions Steps */}
        <section id="admissions" className="bg-surface border-y border-border">
          <div className="max-w-7xl mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-sm font-medium text-accent">Admissions</p>
              <h2 className="font-serif text-3xl font-semibold text-ink">
                A clear, four-step application process.
              </h2>
              <p className="text-base text-muted">
                Applications are reviewed on a rolling basis. Personal data is processed with
                explicit consent in compliance with the DPDP Act 2023.
              </p>
              <div className="pt-2">
                <Button variant="primary" onClick={() => onNavigate('register')}>
                  Create Applicant Account
                </Button>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-border">
              {ADMISSION_STEPS.map((item) => (
                <div key={item.step} className="py-6 first:pt-0 last:pb-0 flex gap-6">
                  <span className="text-sm font-semibold text-accent tabular-nums pt-0.5 shrink-0">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-ink">{item.title}</h3>
                    <p className="text-sm text-muted mt-1">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Placements — Asymmetric Split */}
        <section id="placements" className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-3">
                <p className="text-sm font-medium text-accent">Placements</p>
                <h2 className="font-serif text-3xl font-semibold text-ink">
                  Consistent outcomes with leading engineering and finance employers.
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {PLACEMENT_HIGHLIGHTS.map((item) => (
                  <Card key={item.label} className="p-6">
                    <p className="text-3xl font-semibold text-ink tracking-tight">{item.metric}</p>
                    <p className="text-sm text-muted mt-1">{item.label}</p>
                  </Card>
                ))}
              </div>
            </div>

            <Card className="lg:col-span-5 p-6 space-y-4">
              <h3 className="text-base font-semibold text-ink">Recent Recruiting Partners</h3>
              <p className="text-sm text-muted">
                Selected organizations that hired from the 2025 and 2026 graduating cohorts.
              </p>
              <ul className="divide-y divide-border pt-2">
                {RECRUITERS.map((company) => (
                  <li key={company} className="py-2.5 text-sm font-medium text-ink">
                    {company}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </section>

        {/* Events */}
        <section id="events" className="bg-surface border-y border-border">
          <div className="max-w-7xl mx-auto px-6 py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2">
                <p className="text-sm font-medium text-accent">Campus Calendar</p>
                <h2 className="font-serif text-3xl font-semibold text-ink">Upcoming Events</h2>
              </div>
              <p className="text-sm text-muted max-w-md">
                Open to students, prospective families, alumni, and visiting researchers.
              </p>
            </div>

            <div className="divide-y divide-border border-t border-b border-border">
              {events.length === 0 ? (
                <EmptyState
                  title="No upcoming events"
                  description="Events published in the CMS will appear here automatically."
                />
              ) : (
                events.map((ev) => (
                  <div
                    key={ev.id || ev.title}
                    className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
                  >
                    <div className="md:col-span-3 flex items-center gap-2 text-sm font-medium text-ink">
                      <Calendar className="w-4 h-4 text-accent shrink-0" />
                      <span>{ev.startDate ? new Date(ev.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}</span>
                    </div>
                    <div className="md:col-span-6 space-y-1">
                      <h3 className="text-base font-semibold text-ink">{ev.title}</h3>
                      <p className="text-sm text-muted">{ev.description}</p>
                    </div>
                    <div className="md:col-span-3 md:text-right text-sm text-muted">
                      <p>{ev.location || 'Campus'}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-sm font-medium text-accent">Contact</p>
              <h2 className="font-serif text-3xl font-semibold text-ink">
                Speak with the Admissions Office.
              </h2>
              <p className="text-base text-muted">
                Office hours are Monday through Saturday, 9:00 AM to 5:00 PM IST.
              </p>
            </div>

            <Card className="lg:col-span-7 p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-medium text-ink">
                  <MapPin className="w-4 h-4 text-accent" />
                  <span>Campus Address</span>
                </div>
                <p className="text-sm text-muted">
                  14 University Road, Shivajinagar
                  <br />
                  Pune, Maharashtra 411005
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-medium text-ink">
                  <Phone className="w-4 h-4 text-accent" />
                  <span>Phone</span>
                </div>
                <p className="text-sm text-muted">+91 20 2565 4010</p>
                <div className="flex items-center gap-2 text-sm font-medium text-ink pt-2">
                  <Mail className="w-4 h-4 text-accent" />
                  <span>Email</span>
                </div>
                <p className="text-sm text-muted">admissions@deccaninstitute.edu.in</p>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <footer className="bg-surface border-t border-border">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted">
          <p>&copy; {new Date().getFullYear()} Deccan Institute of Technology &amp; Management.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="hover:text-ink transition-colors duration-150"
            >
              ERP Portal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="hover:text-ink transition-colors duration-150"
            >
              Admissions
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
