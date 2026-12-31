import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

// Set deterministic test environment BEFORE importing app / env
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/college_erp_test';
process.env.JWT_ACCESS_SECRET = 'test_secret_key_that_is_well_over_32_characters_long_12345';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_DAYS = '7';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.MAX_FAILED_LOGIN_ATTEMPTS = '3';
process.env.LOCKOUT_DURATION_MINUTES = '15';
process.env.CORS_ORIGINS = 'http://localhost:5173';

const request = (await import('supertest')).default;
const { createApp } = await import('../src/app.js');
const { redactSensitiveData } = await import('../src/utils/audit.js');
const { hashPassword } = await import('../src/utils/security.js');

function createMockDb() {
  const roles = new Map();
  const permissions = new Map();
  const rolePermissions = [];
  const users = new Map();
  const sessions = new Map();
  const consentLogs = [];
  const auditLogs = [];

  const permKeys = [
    ['users:read', 'users'],
    ['users:create', 'users'],
    ['users:update', 'users'],
    ['users:delete', 'users'],
    ['users:reset_password', 'users'],
    ['users:revoke_sessions', 'users'],
    ['roles:read', 'roles'],
    ['roles:manage', 'roles'],
    ['audit:read', 'audit'],
    ['profile:read', 'profile'],
    ['profile:update', 'profile'],
    ['admissions:apply', 'admissions'],
  ];

  for (const [key, module] of permKeys) {
    const p = { id: crypto.randomUUID(), key, module, description: key, createdAt: new Date() };
    permissions.set(key, p);
  }

  function addRole(name, isSystem, pKeys) {
    const r = {
      id: crypto.randomUUID(),
      name,
      description: `${name} role`,
      isSystem,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    roles.set(r.id, r);
    for (const k of pKeys) {
      const p = permissions.get(k);
      if (p) rolePermissions.push({ roleId: r.id, permissionId: p.id, grantedAt: new Date() });
    }
    return r;
  }

  const superAdminRole = addRole('SUPER_ADMIN', true, permKeys.map(([k]) => k));
  const adminRole = addRole('ADMIN', true, [
    'users:read', 'users:create', 'users:update', 'users:delete',
    'users:reset_password', 'users:revoke_sessions', 'roles:read', 'audit:read',
    'profile:read', 'profile:update',
  ]);
  const facultyRole = addRole('FACULTY', true, ['profile:read', 'profile:update']);
  const applicantRole = addRole('APPLICANT', true, ['profile:read', 'profile:update', 'admissions:apply']);

  function hydrateRole(role) {
    if (!role) return null;
    const rps = rolePermissions
      .filter((rp) => rp.roleId === role.id)
      .map((rp) => {
        const perm = [...permissions.values()].find((p) => p.id === rp.permissionId);
        return { ...rp, permission: perm };
      });
    const userCount = [...users.values()].filter((u) => u.roleId === role.id && !u.deletedAt).length;
    return { ...role, permissions: rps, _count: { users: userCount } };
  }

  function hydrateUser(user) {
    if (!user) return null;
    const role = hydrateRole(roles.get(user.roleId));
    const activeSessions = [...sessions.values()].filter(
      (s) => s.userId === user.id && !s.revokedAt && s.expiresAt > new Date()
    ).length;
    const consentCount = consentLogs.filter((c) => c.userId === user.id).length;
    return {
      ...user,
      role,
      _count: { sessions: activeSessions, consentLogs: consentCount },
    };
  }

  function matchesWhere(user, where = {}) {
    if (where.id && user.id !== where.id) return false;
    if (where.email && user.email !== where.email) return false;
    if ('deletedAt' in where && where.deletedAt === null && user.deletedAt !== null) return false;
    if ('isActive' in where && user.isActive !== where.isActive) return false;
    if (where.role?.name) {
      const r = roles.get(user.roleId);
      if (!r || r.name !== where.role.name) return false;
    }
    if (where.OR) {
      const hit = where.OR.some((clause) => {
        if (clause.email?.contains) return user.email.toLowerCase().includes(clause.email.contains.toLowerCase());
        if (clause.fullName?.contains) return user.fullName.toLowerCase().includes(clause.fullName.contains.toLowerCase());
        if (clause.phone?.contains) return (user.phone || '').toLowerCase().includes(clause.phone.contains.toLowerCase());
        return false;
      });
      if (!hit) return false;
    }
    return true;
  }

  const db = {
    __store: { roles, permissions, rolePermissions, users, sessions, consentLogs, auditLogs },
    __roles: { superAdminRole, adminRole, facultyRole, applicantRole },
    $queryRaw: async () => [{ '?column?': 1 }],
    $transaction: async (fn) => fn(db),
    role: {
      findUnique: async ({ where }) => {
        const found = where.id
          ? roles.get(where.id)
          : [...roles.values()].find((r) => r.name === where.name);
        return found ? hydrateRole(found) : null;
      },
      findMany: async () => [...roles.values()].map(hydrateRole),
      create: async ({ data }) => {
        const r = {
          id: crypto.randomUUID(),
          name: data.name,
          description: data.description ?? null,
          isSystem: Boolean(data.isSystem),
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        roles.set(r.id, r);
        for (const p of data.permissions?.create || []) {
          rolePermissions.push({ roleId: r.id, permissionId: p.permissionId, grantedAt: new Date() });
        }
        return hydrateRole(r);
      },
      update: async ({ where, data }) => {
        const r = roles.get(where.id);
        Object.assign(r, data, { updatedAt: new Date() });
        return hydrateRole(r);
      },
      delete: async ({ where }) => {
        const r = roles.get(where.id);
        roles.delete(where.id);
        for (let i = rolePermissions.length - 1; i >= 0; i--) {
          if (rolePermissions[i].roleId === where.id) rolePermissions.splice(i, 1);
        }
        return r;
      },
    },
    permission: {
      findMany: async ({ where } = {}) => {
        let arr = [...permissions.values()];
        if (where?.key?.in) arr = arr.filter((p) => where.key.in.includes(p.key));
        if (where?.module) arr = arr.filter((p) => p.module === where.module);
        return arr;
      },
    },
    rolePermission: {
      deleteMany: async ({ where }) => {
        let count = 0;
        for (let i = rolePermissions.length - 1; i >= 0; i--) {
          if (rolePermissions[i].roleId === where.roleId) {
            rolePermissions.splice(i, 1);
            count++;
          }
        }
        return { count };
      },
      createMany: async ({ data }) => {
        for (const row of data) {
          rolePermissions.push({ ...row, grantedAt: new Date() });
        }
        return { count: data.length };
      },
    },
    user: {
      findUnique: async ({ where }) => {
        const u = where.id
          ? users.get(where.id)
          : [...users.values()].find((x) => x.email === where.email);
        return u ? hydrateUser(u) : null;
      },
      findFirst: async ({ where }) => {
        const u = [...users.values()].find((x) => matchesWhere(x, where));
        return u ? hydrateUser(u) : null;
      },
      findMany: async ({ where, skip = 0, take = 20 }) => {
        return [...users.values()]
          .filter((x) => matchesWhere(x, where))
          .slice(skip, skip + take)
          .map(hydrateUser);
      },
      count: async ({ where }) => [...users.values()].filter((x) => matchesWhere(x, where)).length,
      create: async ({ data }) => {
        const u = {
          id: crypto.randomUUID(),
          email: data.email,
          passwordHash: data.passwordHash,
          fullName: data.fullName,
          phone: data.phone ?? null,
          isActive: data.isActive ?? true,
          isEmailVerified: data.isEmailVerified ?? false,
          failedLoginAttempts: 0,
          lockedUntil: null,
          lastLoginAt: null,
          passwordChangedAt: null,
          consentAcceptedAt: data.consentAcceptedAt ?? null,
          consentVersion: data.consentVersion ?? null,
          roleId: data.roleId,
          createdById: data.createdById ?? null,
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
        };
        users.set(u.id, u);
        return hydrateUser(u);
      },
      update: async ({ where, data }) => {
        const u = users.get(where.id);
        Object.assign(u, data, { updatedAt: new Date() });
        return hydrateUser(u);
      },
    },
    session: {
      create: async ({ data }) => {
        const s = { id: crypto.randomUUID(), ...data, revokedAt: null, createdAt: new Date() };
        sessions.set(s.id, s);
        return s;
      },
      findUnique: async ({ where }) => {
        const s = [...sessions.values()].find((x) => x.refreshTokenHash === where.refreshTokenHash);
        if (!s) return null;
        return { ...s, user: hydrateUser(users.get(s.userId)) };
      },
      update: async ({ where, data }) => {
        const s = sessions.get(where.id);
        Object.assign(s, data);
        return s;
      },
      updateMany: async ({ where, data }) => {
        let count = 0;
        for (const s of sessions.values()) {
          if (where.userId && s.userId !== where.userId) continue;
          if ('revokedAt' in where && where.revokedAt === null && s.revokedAt !== null) continue;
          Object.assign(s, data);
          count++;
        }
        return { count };
      },
    },
    consentLog: {
      create: async ({ data }) => {
        const c = { id: crypto.randomUUID(), ...data, createdAt: new Date() };
        consentLogs.push(c);
        return c;
      },
      findMany: async ({ where }) => consentLogs.filter((c) => c.userId === where.userId),
    },
    auditLog: {
      create: async ({ data }) => {
        const a = { id: crypto.randomUUID(), ...data, createdAt: new Date() };
        auditLogs.unshift(a);
        return a;
      },
      findMany: async ({ where = {}, skip = 0, take = 25 }) => {
        const filtered = auditLogs.filter((a) => {
          if (where.action && a.action !== where.action) return false;
          if (where.entityType && a.entityType !== where.entityType) return false;
          if (where.actorId && a.actorId !== where.actorId) return false;
          return true;
        });
        return filtered.slice(skip, skip + take).map((a) => ({
          ...a,
          actor: a.actorId ? hydrateUser(users.get(a.actorId)) : null,
        }));
      },
      count: async ({ where = {} }) =>
        auditLogs.filter((a) => {
          if (where.action && a.action !== where.action) return false;
          if (where.entityType && a.entityType !== where.entityType) return false;
          if (where.actorId && a.actorId !== where.actorId) return false;
          return true;
        }).length,
      findUnique: async ({ where }) => {
        const a = auditLogs.find((x) => x.id === where.id);
        if (!a) return null;
        return { ...a, actor: a.actorId ? hydrateUser(users.get(a.actorId)) : null };
      },
    },
  };

  return db;
}

function extractRefreshCookie(res) {
  const cookies = res.headers['set-cookie'] || [];
  const rtCookie = cookies.find((c) => c.startsWith('college_erp_rt='));
  if (!rtCookie) return null;
  return rtCookie.split(';')[0].split('=')[1];
}

describe('Stage 1 Foundation — Unit & Integration Tests', () => {
  let db;
  let app;

  beforeEach(() => {
    db = createMockDb();
    app = createApp({ db });
  });

  it('redacts sensitive keys recursively for audit logs', () => {
    const input = {
      email: 'alice@college.edu',
      password: 'Secret@123',
      nested: {
        refreshToken: 'abc',
        authorization: 'Bearer xyz',
        safe: 'ok',
      },
      arr: [{ token: 't1', name: 'x' }],
    };
    const out = redactSensitiveData(input);
    assert.equal(out.email, 'alice@college.edu');
    assert.equal(out.password, '[REDACTED]');
    assert.equal(out.nested.refreshToken, '[REDACTED]');
    assert.equal(out.nested.authorization, '[REDACTED]');
    assert.equal(out.nested.safe, 'ok');
    assert.equal(out.arr[0].token, '[REDACTED]');
    assert.equal(out.arr[0].name, 'x');
  });

  it('serves health and readiness probes', async () => {
    const health = await request(app).get('/api/v1/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);
    assert.equal(health.body.data.status, 'ok');
    assert.ok(health.headers['x-request-id']);

    const ready = await request(app).get('/api/v1/health/ready');
    assert.equal(ready.status, 200);
    assert.equal(ready.body.data.database, 'connected');

    const brokenApp = createApp({
      db: {
        ...db,
        $queryRaw: async () => {
          throw new Error('DB down');
        },
      },
    });
    const down = await request(brokenApp).get('/api/v1/health/ready');
    assert.equal(down.status, 503);
    assert.equal(down.body.error.code, 'DATABASE_UNAVAILABLE');
  });

  it('registers public signup strictly as APPLICANT with DPDP consent', async () => {
    // Missing consent fails
    const noConsent = await request(app).post('/api/v1/auth/register').send({
      email: 'student@example.com',
      password: 'Password@123',
      fullName: 'Asha Student',
      consentAccepted: false,
    });
    assert.equal(noConsent.status, 400);
    assert.equal(noConsent.body.error.code, 'VALIDATION_ERROR');

    // Role injection fails (strict schema)
    const injectedRole = await request(app).post('/api/v1/auth/register').send({
      email: 'hacker@example.com',
      password: 'Password@123',
      fullName: 'Sneaky User',
      consentAccepted: true,
      roleId: db.__roles.superAdminRole.id,
    });
    assert.equal(injectedRole.status, 400);

    // Valid signup succeeds as APPLICANT
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'Asha@Example.com',
      password: 'Password@123',
      fullName: 'Asha Student',
      phone: '+91 9876543210',
      consentAccepted: true,
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.email, 'asha@example.com');
    assert.equal(res.body.data.user.role.name, 'APPLICANT');
    assert.equal(res.body.data.user.passwordHash, undefined);
    assert.ok(res.body.data.accessToken);
    assert.ok(extractRefreshCookie(res));
    assert.equal(db.__store.consentLogs.length, 1);
    assert.equal(db.__store.auditLogs[0].action, 'AUTH_REGISTER');

    // Duplicate email rejected
    const dup = await request(app).post('/api/v1/auth/register').send({
      email: 'asha@example.com',
      password: 'Password@123',
      fullName: 'Asha Again',
      consentAccepted: true,
    });
    assert.equal(dup.status, 409);
  });

  it('locks account after repeated failed logins', async () => {
    const passwordHash = await hashPassword('Correct@123');
    await db.user.create({
      data: {
        email: 'lockme@college.edu',
        passwordHash,
        fullName: 'Lock Test',
        roleId: db.__roles.facultyRole.id,
        isActive: true,
        isEmailVerified: true,
      },
    });

    const a1 = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'lockme@college.edu', password: 'Wrong@123' });
    assert.equal(a1.status, 401);

    const a2 = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'lockme@college.edu', password: 'Wrong@123' });
    assert.equal(a2.status, 401);

    const a3 = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'lockme@college.edu', password: 'Wrong@123' });
    assert.equal(a3.status, 423);

    // Even right password is blocked while locked
    const a4 = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'lockme@college.edu', password: 'Correct@123' });
    assert.equal(a4.status, 423);
  });

  it('rotates refresh tokens and revokes all sessions on token reuse', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      email: 'rotate@example.com',
      password: 'Password@123',
      fullName: 'Rotate User',
      consentAccepted: true,
    });
    const rt1 = extractRefreshCookie(reg);
    assert.ok(rt1);

    const ref1 = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: rt1 });
    assert.equal(ref1.status, 200);
    const rt2 = extractRefreshCookie(ref1);
    assert.ok(rt2);
    assert.notEqual(rt1, rt2);

    // Reuse old rt1 -> triggers reuse detection and revokes rt2 as well!
    const reuse = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: rt1 });
    assert.equal(reuse.status, 401);
    assert.equal(reuse.body.error.code, 'REFRESH_TOKEN_REUSED');

    const afterRevoke = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: rt2 });
    assert.equal(afterRevoke.status, 401);
    assert.ok(db.__store.auditLogs.some((a) => a.action === 'AUTH_REFRESH_REUSE_DETECTED'));
  });

  it('enforces RBAC permissions on users, roles, and audit logs', async () => {
    const applicantRes = await request(app).post('/api/v1/auth/register').send({
      email: 'app@example.com',
      password: 'Password@123',
      fullName: 'Applicant One',
      consentAccepted: true,
    });
    const applicantToken = applicantRes.body.data.accessToken;

    // Unauthenticated
    assert.equal((await request(app).get('/api/v1/users')).status, 401);

    // Applicant denied admin routes
    assert.equal(
      (await request(app).get('/api/v1/users').set('Authorization', `Bearer ${applicantToken}`)).status,
      403
    );
    assert.equal(
      (await request(app).get('/api/v1/roles').set('Authorization', `Bearer ${applicantToken}`)).status,
      403
    );
    assert.equal(
      (await request(app).get('/api/v1/audit-logs').set('Authorization', `Bearer ${applicantToken}`)).status,
      403
    );

    // Admin login
    const adminHash = await hashPassword('Admin@12345');
    const admin = await db.user.create({
      data: {
        email: 'admin@college.edu',
        passwordHash: adminHash,
        fullName: 'College Admin',
        roleId: db.__roles.adminRole.id,
        isActive: true,
        isEmailVerified: true,
      },
    });

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@college.edu', password: 'Admin@12345' });
    const adminToken = loginRes.body.data.accessToken;

    // Admin can list users & create faculty
    const createdFaculty = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'prof@college.edu',
        password: 'Password@123',
        fullName: 'Dr. Rao',
        roleId: db.__roles.facultyRole.id,
      });
    assert.equal(createdFaculty.status, 201);
    assert.equal(createdFaculty.body.data.role.name, 'FACULTY');

    // Admin CANNOT create SUPER_ADMIN
    const esc = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'evil@college.edu',
        password: 'Password@123',
        fullName: 'Escalation',
        roleId: db.__roles.superAdminRole.id,
      });
    assert.equal(esc.status, 403);

    // Admin CANNOT deactivate self
    const selfOff = await request(app)
      .patch(`/api/v1/users/${admin.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    assert.equal(selfOff.status, 400);

    // Admin CAN read audit logs, CANNOT manage roles
    const auditRes = await request(app)
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(auditRes.status, 200);
    assert.ok(auditRes.body.data.length >= 2);

    const roleCreateByAdmin = await request(app)
      .post('/api/v1/roles')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'CUSTOM_ROLE', permissionKeys: ['profile:read'] });
    assert.equal(roleCreateByAdmin.status, 403);

    // SUPER_ADMIN can create & delete custom role, but not delete system role
    const saHash = await hashPassword('Super@12345');
    await db.user.create({
      data: {
        email: 'super@college.edu',
        passwordHash: saHash,
        fullName: 'Super Admin',
        roleId: db.__roles.superAdminRole.id,
        isActive: true,
        isEmailVerified: true,
      },
    });
    const saLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'super@college.edu', password: 'Super@12345' });
    const saToken = saLogin.body.data.accessToken;

    const customRole = await request(app)
      .post('/api/v1/roles')
      .set('Authorization', `Bearer ${saToken}`)
      .send({ name: 'DEAN', description: 'Academic Dean', permissionKeys: ['users:read', 'audit:read'] });
    assert.equal(customRole.status, 201);

    const delSystem = await request(app)
      .delete(`/api/v1/roles/${db.__roles.facultyRole.id}`)
      .set('Authorization', `Bearer ${saToken}`);
    assert.equal(delSystem.status, 400);

    const editSaPerms = await request(app)
      .patch(`/api/v1/roles/${db.__roles.superAdminRole.id}`)
      .set('Authorization', `Bearer ${saToken}`)
      .send({ permissionKeys: ['profile:read'] });
    assert.equal(editSaPerms.status, 400);

    const delCustom = await request(app)
      .delete(`/api/v1/roles/${customRole.body.data.id}`)
      .set('Authorization', `Bearer ${saToken}`);
    assert.equal(delCustom.status, 200);
  });
});
