-- ============================================================================
-- College Website + ERP — Supabase / PostgreSQL Seed SQL (idempotent)
-- Paste into Supabase Dashboard -> SQL Editor -> Run AFTER init_supabase.sql
--
-- Note: For the initial SUPER_ADMIN account (requires bcrypt password hashing),
-- run `npm.cmd run prisma:seed` after setting SEED_ADMIN_EMAIL and
-- SEED_ADMIN_PASSWORD in your local .env file.
-- ============================================================================

-- 1. Roles
INSERT INTO "roles" ("id", "name", "description", "is_system", "updated_at")
VALUES
  (gen_random_uuid(), 'SUPER_ADMIN', 'Full platform control', true, NOW()),
  (gen_random_uuid(), 'ADMIN', 'College administrator', true, NOW()),
  (gen_random_uuid(), 'PRINCIPAL', 'College leadership', true, NOW()),
  (gen_random_uuid(), 'HOD', 'Head of Department', true, NOW()),
  (gen_random_uuid(), 'FACULTY', 'Teaching faculty', true, NOW()),
  (gen_random_uuid(), 'ACCOUNTANT', 'Finance and fees office', true, NOW()),
  (gen_random_uuid(), 'LIBRARIAN', 'Library staff', true, NOW()),
  (gen_random_uuid(), 'EXAM_CELL', 'Examination cell staff', true, NOW()),
  (gen_random_uuid(), 'PLACEMENT_OFFICER', 'Placement cell officer', true, NOW()),
  (gen_random_uuid(), 'STAFF', 'General administrative staff', true, NOW()),
  (gen_random_uuid(), 'STUDENT', 'Enrolled student', true, NOW()),
  (gen_random_uuid(), 'PARENT', 'Parent or guardian', true, NOW()),
  (gen_random_uuid(), 'APPLICANT', 'Public sign-up applicant', true, NOW())
ON CONFLICT ("name") DO NOTHING;

-- 2. Permissions
INSERT INTO "permissions" ("id", "key", "module", "description")
VALUES
  (gen_random_uuid(), 'users:read', 'users', 'View user accounts'),
  (gen_random_uuid(), 'users:create', 'users', 'Create user accounts'),
  (gen_random_uuid(), 'users:update', 'users', 'Update user accounts'),
  (gen_random_uuid(), 'users:delete', 'users', 'Soft-delete user accounts'),
  (gen_random_uuid(), 'users:reset_password', 'users', 'Force-reset passwords'),
  (gen_random_uuid(), 'users:revoke_sessions', 'users', 'Revoke user sessions'),
  (gen_random_uuid(), 'roles:read', 'roles', 'View roles and permissions'),
  (gen_random_uuid(), 'roles:manage', 'roles', 'Manage roles and permissions'),
  (gen_random_uuid(), 'audit:read', 'audit', 'View audit logs'),
  (gen_random_uuid(), 'profile:read', 'profile', 'View own profile'),
  (gen_random_uuid(), 'profile:update', 'profile', 'Update own profile/password'),
  (gen_random_uuid(), 'academic:read', 'academic', 'View academic structure'),
  (gen_random_uuid(), 'academic:manage', 'academic', 'Manage academic structure'),
  (gen_random_uuid(), 'admissions:apply', 'admissions', 'Submit own admission application'),
  (gen_random_uuid(), 'admissions:read', 'admissions', 'View all admission applications'),
  (gen_random_uuid(), 'admissions:manage', 'admissions', 'Review and enroll applicants'),
  (gen_random_uuid(), 'cms:manage', 'cms', 'Manage announcements, events, and pages'),
  (gen_random_uuid(), 'students:read', 'students', 'View students'),
  (gen_random_uuid(), 'students:manage', 'students', 'Manage students'),
  (gen_random_uuid(), 'faculty:read', 'faculty', 'View faculty and staff'),
  (gen_random_uuid(), 'faculty:manage', 'faculty', 'Manage faculty and staff'),
  (gen_random_uuid(), 'timetable:read', 'timetable', 'View timetable'),
  (gen_random_uuid(), 'timetable:manage', 'timetable', 'Manage timetable'),
  (gen_random_uuid(), 'attendance:read', 'attendance', 'View attendance'),
  (gen_random_uuid(), 'attendance:mark', 'attendance', 'Mark attendance'),
  (gen_random_uuid(), 'fees:read', 'fees', 'View fees and payments'),
  (gen_random_uuid(), 'fees:manage', 'fees', 'Manage fee structures and payments'),
  (gen_random_uuid(), 'exams:read', 'exams', 'View exams and results'),
  (gen_random_uuid(), 'exams:manage', 'exams', 'Manage exams, marks, and results'),
  (gen_random_uuid(), 'lms:read', 'lms', 'View assignments and submissions'),
  (gen_random_uuid(), 'lms:manage', 'lms', 'Create assignments and grade submissions'),
  (gen_random_uuid(), 'library:read', 'library', 'View library catalog'),
  (gen_random_uuid(), 'library:manage', 'library', 'Manage books and issues'),
  (gen_random_uuid(), 'hostel:manage', 'hostel', 'Manage hostels and rooms'),
  (gen_random_uuid(), 'transport:manage', 'transport', 'Manage vehicles and routes'),
  (gen_random_uuid(), 'placement:read', 'placement', 'View placement drives'),
  (gen_random_uuid(), 'placement:manage', 'placement', 'Manage companies and placements'),
  (gen_random_uuid(), 'payroll:manage', 'payroll', 'Manage faculty payroll'),
  (gen_random_uuid(), 'leave:manage', 'leave', 'Approve or reject leave requests'),
  (gen_random_uuid(), 'analytics:read', 'analytics', 'View analytics and export CSV reports')
ON CONFLICT ("key") DO NOTHING;

-- Grant all permissions to SUPER_ADMIN
INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."name" = 'SUPER_ADMIN'
ON CONFLICT DO NOTHING;

-- Grant APPLICANT baseline permissions
INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
JOIN "permissions" p ON p."key" IN ('profile:read', 'profile:update', 'academic:read', 'admissions:apply')
WHERE r."name" = 'APPLICANT'
ON CONFLICT DO NOTHING;

-- 3. Academic Year
INSERT INTO "academic_years" ("id", "label", "start_date", "end_date", "is_current", "updated_at")
VALUES (gen_random_uuid(), '2026-27', '2026-07-01', '2027-06-30', true, NOW())
ON CONFLICT ("label") DO NOTHING;

-- 4. Departments
INSERT INTO "departments" ("id", "code", "name", "description", "is_active", "updated_at")
VALUES
  (gen_random_uuid(), 'CSE', 'Computer Science & Engineering', 'Computing, systems, and AI', true, NOW()),
  (gen_random_uuid(), 'ECE', 'Electronics & Communication', 'Embedded systems and VLSI', true, NOW()),
  (gen_random_uuid(), 'MGMT', 'Management Studies', 'Business administration and analytics', true, NOW())
ON CONFLICT ("code") DO NOTHING;

-- 5. Courses
INSERT INTO "courses" ("id", "code", "name", "degree_type", "duration_years", "total_semesters", "intake_capacity", "department_id", "is_active", "updated_at")
SELECT gen_random_uuid(), 'BTECH-CSE', 'B.Tech in Computer Science & Engineering', 'Undergraduate', 4, 8, 120, d."id", true, NOW()
FROM "departments" d WHERE d."code" = 'CSE'
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "courses" ("id", "code", "name", "degree_type", "duration_years", "total_semesters", "intake_capacity", "department_id", "is_active", "updated_at")
SELECT gen_random_uuid(), 'BTECH-ECE', 'B.Tech in Electronics & Communication', 'Undergraduate', 4, 8, 60, d."id", true, NOW()
FROM "departments" d WHERE d."code" = 'ECE'
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "courses" ("id", "code", "name", "degree_type", "duration_years", "total_semesters", "intake_capacity", "department_id", "is_active", "updated_at")
SELECT gen_random_uuid(), 'MCA', 'Master of Computer Applications', 'Postgraduate', 2, 4, 60, d."id", true, NOW()
FROM "departments" d WHERE d."code" = 'CSE'
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "courses" ("id", "code", "name", "degree_type", "duration_years", "total_semesters", "intake_capacity", "department_id", "is_active", "updated_at")
SELECT gen_random_uuid(), 'BBA', 'Bachelor of Business Administration', 'Undergraduate', 3, 6, 90, d."id", true, NOW()
FROM "departments" d WHERE d."code" = 'MGMT'
ON CONFLICT ("code") DO NOTHING;

-- 6. Public Website Content
INSERT INTO "website_contents" ("id", "slug", "title", "body", "section", "is_published", "updated_at")
VALUES (
  gen_random_uuid(),
  'home-hero',
  'Rigorous education built for the next decade of builders and leaders.',
  'Deccan Institute brings together engineering, computing, and management under one unified campus.',
  'HERO',
  true,
  NOW()
)
ON CONFLICT ("slug") DO NOTHING;

-- 7. Sample Announcements & Events
INSERT INTO "announcements" ("id", "title", "body", "category", "is_pinned", "is_published", "updated_at")
VALUES (
  gen_random_uuid(),
  '2026–27 Admissions Open — Round 1 deadline 31 January 2027',
  'Online applications are now open for Undergraduate and Postgraduate programs.',
  'ADMISSIONS',
  true,
  true,
  NOW()
);

INSERT INTO "events" ("id", "title", "description", "location", "start_date", "is_published", "updated_at")
VALUES
  (gen_random_uuid(), 'Annual Systems & Engineering Symposium', 'Research paper presentations and industry panels.', 'Main Auditorium, Block A', '2027-01-18 09:30:00', true, NOW()),
  (gen_random_uuid(), 'Open House & Campus Tour', 'Guided walkthrough of laboratories, library, and hostels.', 'Admissions Office', '2027-02-04 10:00:00', true, NOW());
