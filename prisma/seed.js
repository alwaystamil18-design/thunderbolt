import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const PERMISSIONS = [
  // Stage 1: Foundation
  { key: 'users:read', module: 'users', description: 'View user accounts' },
  { key: 'users:create', module: 'users', description: 'Create user accounts' },
  { key: 'users:update', module: 'users', description: 'Update user accounts' },
  { key: 'users:delete', module: 'users', description: 'Soft-delete user accounts' },
  { key: 'users:reset_password', module: 'users', description: 'Force-reset passwords' },
  { key: 'users:revoke_sessions', module: 'users', description: 'Revoke user sessions' },
  { key: 'roles:read', module: 'roles', description: 'View roles and permissions' },
  { key: 'roles:manage', module: 'roles', description: 'Manage roles and permissions' },
  { key: 'audit:read', module: 'audit', description: 'View audit logs' },
  { key: 'profile:read', module: 'profile', description: 'View own profile' },
  { key: 'profile:update', module: 'profile', description: 'Update own profile/password' },

  // Stage 2: Academic Setup
  { key: 'academic:read', module: 'academic', description: 'View departments, courses, years, sections' },
  { key: 'academic:manage', module: 'academic', description: 'Manage academic structure' },

  // Stage 3: Admissions
  { key: 'admissions:apply', module: 'admissions', description: 'Submit and view own admission application' },
  { key: 'admissions:read', module: 'admissions', description: 'View all admission applications' },
  { key: 'admissions:manage', module: 'admissions', description: 'Review, approve, reject, and enroll applicants' },

  // Stage 4: Public CMS
  { key: 'cms:manage', module: 'cms', description: 'Manage announcements, events, and website pages' },

  // Stage 5: SIS / Faculty / Attendance
  { key: 'students:read', module: 'students', description: 'View students' },
  { key: 'students:manage', module: 'students', description: 'Manage students' },
  { key: 'faculty:read', module: 'faculty', description: 'View faculty and staff' },
  { key: 'faculty:manage', module: 'faculty', description: 'Manage faculty and staff' },
  { key: 'timetable:read', module: 'timetable', description: 'View timetable' },
  { key: 'timetable:manage', module: 'timetable', description: 'Manage timetable' },
  { key: 'attendance:read', module: 'attendance', description: 'View attendance' },
  { key: 'attendance:mark', module: 'attendance', description: 'Mark attendance' },

  // Stage 6: Fees & Finance
  { key: 'fees:read', module: 'fees', description: 'View fees and payments' },
  { key: 'fees:manage', module: 'fees', description: 'Manage fee structures, scholarships, billing, payments' },

  // Stage 7: Exams, Results, Certificates
  { key: 'exams:read', module: 'exams', description: 'View exams, marks, results, certificates' },
  { key: 'exams:manage', module: 'exams', description: 'Manage exams, marks, results, certificates' },

  // Stage 8: LMS & Campus
  { key: 'lms:read', module: 'lms', description: 'View assignments and submissions' },
  { key: 'lms:manage', module: 'lms', description: 'Create assignments and grade submissions' },
  { key: 'library:read', module: 'library', description: 'View library catalog' },
  { key: 'library:manage', module: 'library', description: 'Manage books and issue/return' },
  { key: 'hostel:manage', module: 'hostel', description: 'Manage hostels and rooms' },
  { key: 'transport:manage', module: 'transport', description: 'Manage vehicles and routes' },
  { key: 'placement:read', module: 'placement', description: 'View placement drives' },
  { key: 'placement:manage', module: 'placement', description: 'Manage companies and placement drives' },

  // Stage 9: HR, Payroll, Analytics
  { key: 'payroll:manage', module: 'payroll', description: 'Manage faculty payroll' },
  { key: 'leave:manage', module: 'leave', description: 'Approve or reject leave requests' },
  { key: 'analytics:read', module: 'analytics', description: 'View ERP analytics and export CSV reports' },
];

const ALL_KEYS = PERMISSIONS.map((p) => p.key);

const ROLES = [
  { name: 'SUPER_ADMIN', description: 'Full platform control', isSystem: true, permissions: ALL_KEYS },
  {
    name: 'ADMIN',
    description: 'College administrator',
    isSystem: true,
    permissions: ALL_KEYS.filter((k) => k !== 'roles:manage'),
  },
  {
    name: 'PRINCIPAL',
    description: 'College leadership',
    isSystem: true,
    permissions: [
      'users:read', 'roles:read', 'audit:read', 'profile:read', 'profile:update',
      'academic:read', 'admissions:read', 'students:read', 'faculty:read', 'timetable:read',
      'attendance:read', 'fees:read', 'exams:read', 'lms:read', 'library:read',
      'placement:read', 'leave:manage', 'analytics:read',
    ],
  },
  {
    name: 'HOD',
    description: 'Head of Department',
    isSystem: true,
    permissions: [
      'users:read', 'profile:read', 'profile:update', 'academic:read', 'students:read',
      'faculty:read', 'timetable:read', 'timetable:manage', 'attendance:read', 'attendance:mark',
      'exams:read', 'lms:read', 'lms:manage', 'leave:manage', 'analytics:read',
    ],
  },
  {
    name: 'FACULTY',
    description: 'Teaching faculty',
    isSystem: true,
    permissions: [
      'profile:read', 'profile:update', 'academic:read', 'students:read', 'timetable:read',
      'attendance:read', 'attendance:mark', 'exams:read', 'exams:manage', 'lms:read', 'lms:manage',
      'library:read',
    ],
  },
  {
    name: 'ACCOUNTANT',
    description: 'Finance & fees office',
    isSystem: true,
    permissions: ['profile:read', 'profile:update', 'students:read', 'fees:read', 'fees:manage', 'payroll:manage', 'analytics:read'],
  },
  {
    name: 'LIBRARIAN',
    description: 'Library staff',
    isSystem: true,
    permissions: ['profile:read', 'profile:update', 'students:read', 'library:read', 'library:manage'],
  },
  {
    name: 'EXAM_CELL',
    description: 'Examination cell staff',
    isSystem: true,
    permissions: ['profile:read', 'profile:update', 'academic:read', 'students:read', 'exams:read', 'exams:manage'],
  },
  {
    name: 'PLACEMENT_OFFICER',
    description: 'Placement cell officer',
    isSystem: true,
    permissions: ['profile:read', 'profile:update', 'students:read', 'placement:read', 'placement:manage'],
  },
  { name: 'STAFF', description: 'General staff', isSystem: true, permissions: ['profile:read', 'profile:update', 'academic:read', 'cms:manage'] },
  {
    name: 'STUDENT',
    description: 'Enrolled student',
    isSystem: true,
    permissions: ['profile:read', 'profile:update', 'academic:read', 'timetable:read', 'attendance:read', 'fees:read', 'exams:read', 'lms:read', 'library:read', 'placement:read'],
  },
  {
    name: 'PARENT',
    description: 'Parent or guardian',
    isSystem: true,
    permissions: ['profile:read', 'profile:update', 'attendance:read', 'fees:read', 'exams:read'],
  },
  {
    name: 'APPLICANT',
    description: 'Public sign-up applicant',
    isSystem: true,
    permissions: ['profile:read', 'profile:update', 'academic:read', 'admissions:apply'],
  },
];

async function seed() {
  console.log('Seeding permissions...');
  const permMap = new Map();
  for (const perm of PERMISSIONS) {
    const record = await prisma.permission.upsert({
      where: { key: perm.key },
      update: { module: perm.module, description: perm.description },
      create: perm,
    });
    permMap.set(record.key, record);
  }

  console.log('Seeding roles...');
  const roleMap = new Map();
  for (const roleDef of ROLES) {
    const role = await prisma.role.upsert({
      where: { name: roleDef.name },
      update: { description: roleDef.description, isSystem: roleDef.isSystem },
      create: { name: roleDef.name, description: roleDef.description, isSystem: roleDef.isSystem },
    });
    roleMap.set(role.name, role);

    for (const key of roleDef.permissions) {
      const p = permMap.get(key);
      if (!p) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: p.id } },
        update: {},
        create: { roleId: role.id, permissionId: p.id },
      });
    }
  }

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'superadmin@college.edu').trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@12345';
  const adminName = process.env.SEED_ADMIN_NAME || 'System Super Admin';
  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 12);

  let admin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!admin) {
    admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, saltRounds),
        fullName: adminName,
        isActive: true,
        isEmailVerified: true,
        roleId: roleMap.get('SUPER_ADMIN').id,
        consentAcceptedAt: new Date(),
        consentVersion: process.env.DEFAULT_CONSENT_VERSION || '1.0',
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: 'SYSTEM_SEED_ADMIN',
        entityType: 'User',
        entityId: admin.id,
        metadata: { email: admin.email, role: 'SUPER_ADMIN' },
      },
    });
  }

  console.log('Seeding baseline academic & CMS data...');
  const csDept = await prisma.department.upsert({
    where: { code: 'CSE' },
    update: {},
    create: { code: 'CSE', name: 'Computer Science & Engineering', description: 'Department of CS and AI' },
  });
  await prisma.academicYear.upsert({
    where: { label: '2026-27' },
    update: { isCurrent: true },
    create: { label: '2026-27', startDate: new Date('2026-07-01'), endDate: new Date('2027-06-30'), isCurrent: true },
  });
  const btech = await prisma.course.upsert({
    where: { code: 'BTECH-CSE' },
    update: {},
    create: {
      code: 'BTECH-CSE',
      name: 'B.Tech Computer Science & Engineering',
      degreeType: 'UG',
      durationYears: 4,
      totalSemesters: 8,
      intakeCapacity: 120,
      departmentId: csDept.id,
    },
  });
  const sem1 = await prisma.semester.upsert({
    where: { courseId_number: { courseId: btech.id, number: 1 } },
    update: {},
    create: { courseId: btech.id, number: 1, label: 'Semester 1' },
  });
  await prisma.section.upsert({
    where: { semesterId_name: { semesterId: sem1.id, name: 'A' } },
    update: {},
    create: { semesterId: sem1.id, name: 'A', capacity: 60 },
  });
  await prisma.subject.upsert({
    where: { code: 'CS101' },
    update: {},
    create: { code: 'CS101', name: 'Programming Fundamentals', credits: 4, courseId: btech.id, semesterId: sem1.id },
  });
  await prisma.websiteContent.upsert({
    where: { slug: 'home-hero' },
    update: {},
    create: {
      slug: 'home-hero',
      title: 'Welcome to Our College',
      body: 'Empowering students with academic excellence, innovation, and industry-ready skills.',
      section: 'HERO',
    },
  });

  console.log(`Seed complete: ${PERMISSIONS.length} permissions, ${ROLES.length} roles.`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
