import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { getRequestContext } from '../utils/audit.js';
import {
  generateRefreshToken,
  getRefreshExpiryDate,
  hashPassword,
  hashToken,
  sanitizeUser,
  signAccessToken,
  verifyPassword,
} from '../utils/security.js';
import { recordAuditLog } from './audit.service.js';

const USER_WITH_ROLE_INCLUDE = {
  role: {
    include: {
      permissions: {
        include: { permission: true },
      },
    },
  },
};

export async function registerApplicant(db, payload, req) {
  const existing = await db.user.findUnique({
    where: { email: payload.email },
    select: { id: true },
  });

  if (existing) {
    throw AppError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  }

  const applicantRole = await db.role.findUnique({
    where: { name: 'APPLICANT' },
  });

  if (!applicantRole) {
    throw new AppError(
      500,
      'ROLE_NOT_SEEDED',
      'APPLICANT role is missing. Run database seed before accepting sign-ups.'
    );
  }

  const passwordHash = await hashPassword(payload.password);
  const consentVersion = payload.consentVersion || env.DEFAULT_CONSENT_VERSION;
  const now = new Date();
  const ctx = getRequestContext(req);

  const user = await db.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: payload.email,
        passwordHash,
        fullName: payload.fullName,
        phone: payload.phone ?? null,
        roleId: applicantRole.id,
        isActive: true,
        isEmailVerified: false,
        consentAcceptedAt: now,
        consentVersion,
      },
      include: USER_WITH_ROLE_INCLUDE,
    });

    await tx.consentLog.create({
      data: {
        userId: created.id,
        purpose: 'ACCOUNT_AND_ADMISSIONS_PROCESSING',
        version: consentVersion,
        granted: true,
        ipAddress: ctx.ipAddress ?? null,
        userAgent: ctx.userAgent ?? null,
        metadata: { source: 'public_signup', dpdpAct: '2023' },
      },
    });

    return created;
  });

  const refreshToken = generateRefreshToken();
  await db.session.create({
    data: {
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      userAgent: ctx.userAgent ?? null,
      ipAddress: ctx.ipAddress ?? null,
      expiresAt: getRefreshExpiryDate(),
    },
  });

  await recordAuditLog(db, {
    actorId: user.id,
    action: 'AUTH_REGISTER',
    entityType: 'User',
    entityId: user.id,
    req,
    statusCode: 201,
    metadata: { role: 'APPLICANT', consentVersion },
  });

  const accessToken = signAccessToken(user);
  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
}

export async function login(db, { email, password }, req) {
  const user = await db.user.findUnique({
    where: { email },
    include: USER_WITH_ROLE_INCLUDE,
  });

  if (!user || user.deletedAt) {
    await recordAuditLog(db, {
      action: 'AUTH_LOGIN_FAILED',
      entityType: 'User',
      req,
      statusCode: 401,
      metadata: { email, reason: 'USER_NOT_FOUND' },
    });
    throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    await recordAuditLog(db, {
      actorId: user.id,
      action: 'AUTH_LOGIN_BLOCKED',
      entityType: 'User',
      entityId: user.id,
      req,
      statusCode: 403,
      metadata: { reason: 'ACCOUNT_DISABLED' },
    });
    throw AppError.forbidden('Account is deactivated. Contact the college administrator.', 'ACCOUNT_DISABLED');
  }

  const now = new Date();
  if (user.lockedUntil && user.lockedUntil > now) {
    const minutesLeft = Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 60000);
    await recordAuditLog(db, {
      actorId: user.id,
      action: 'AUTH_LOGIN_BLOCKED',
      entityType: 'User',
      entityId: user.id,
      req,
      statusCode: 423,
      metadata: { reason: 'ACCOUNT_LOCKED', lockedUntil: user.lockedUntil.toISOString() },
    });
    throw AppError.locked(
      `Account is temporarily locked due to repeated failed attempts. Try again in ${minutesLeft} minute(s).`
    );
  }

  const passwordValid = await verifyPassword(password, user.passwordHash);
  if (!passwordValid) {
    const attempts = user.failedLoginAttempts + 1;
    const shouldLock = attempts >= env.MAX_FAILED_LOGIN_ATTEMPTS;
    const lockedUntil = shouldLock
      ? new Date(now.getTime() + env.LOCKOUT_DURATION_MINUTES * 60 * 1000)
      : null;

    await db.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: shouldLock ? 0 : attempts,
        lockedUntil,
      },
    });

    await recordAuditLog(db, {
      actorId: user.id,
      action: shouldLock ? 'AUTH_ACCOUNT_LOCKED' : 'AUTH_LOGIN_FAILED',
      entityType: 'User',
      entityId: user.id,
      req,
      statusCode: shouldLock ? 423 : 401,
      metadata: { attempts, shouldLock },
    });

    if (shouldLock) {
      throw AppError.locked(
        `Account locked for ${env.LOCKOUT_DURATION_MINUTES} minutes due to repeated failed attempts.`
      );
    }
    throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const ctx = getRequestContext(req);
  const refreshToken = generateRefreshToken();

  const updatedUser = await db.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: now,
      },
      include: USER_WITH_ROLE_INCLUDE,
    });

    await tx.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: hashToken(refreshToken),
        userAgent: ctx.userAgent ?? null,
        ipAddress: ctx.ipAddress ?? null,
        expiresAt: getRefreshExpiryDate(),
      },
    });

    return updated;
  });

  await recordAuditLog(db, {
    actorId: user.id,
    action: 'AUTH_LOGIN_SUCCESS',
    entityType: 'User',
    entityId: user.id,
    req,
    statusCode: 200,
  });

  const accessToken = signAccessToken(updatedUser);
  return {
    user: sanitizeUser(updatedUser),
    accessToken,
    refreshToken,
  };
}

export async function refreshSession(db, rawRefreshToken, req) {
  if (!rawRefreshToken) {
    throw AppError.unauthorized('Refresh token is required', 'REFRESH_TOKEN_MISSING');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const existingSession = await db.session.findUnique({
    where: { refreshTokenHash: tokenHash },
    include: {
      user: {
        include: USER_WITH_ROLE_INCLUDE,
      },
    },
  });

  if (!existingSession) {
    throw AppError.unauthorized('Invalid refresh token', 'REFRESH_TOKEN_INVALID');
  }

  const now = new Date();

  // Reuse detection: if a revoked token is presented again, revoke ALL active sessions for the user.
  if (existingSession.revokedAt) {
    await db.session.updateMany({
      where: { userId: existingSession.userId, revokedAt: null },
      data: { revokedAt: now },
    });

    await recordAuditLog(db, {
      actorId: existingSession.userId,
      action: 'AUTH_REFRESH_REUSE_DETECTED',
      entityType: 'Session',
      entityId: existingSession.id,
      req,
      statusCode: 401,
      metadata: { revokedAllSessions: true },
    });

    throw AppError.unauthorized(
      'Refresh token has already been used. All sessions have been revoked for security.',
      'REFRESH_TOKEN_REUSED'
    );
  }

  if (existingSession.expiresAt <= now) {
    await db.session.update({
      where: { id: existingSession.id },
      data: { revokedAt: now },
    });
    throw AppError.unauthorized('Refresh token has expired', 'REFRESH_TOKEN_EXPIRED');
  }

  const user = existingSession.user;
  if (!user || user.deletedAt || !user.isActive) {
    await db.session.update({
      where: { id: existingSession.id },
      data: { revokedAt: now },
    });
    throw AppError.unauthorized('Account is no longer active', 'ACCOUNT_DISABLED');
  }

  const newRefreshToken = generateRefreshToken();
  const ctx = getRequestContext(req);

  await db.$transaction(async (tx) => {
    await tx.session.update({
      where: { id: existingSession.id },
      data: { revokedAt: now },
    });

    await tx.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: hashToken(newRefreshToken),
        userAgent: ctx.userAgent ?? null,
        ipAddress: ctx.ipAddress ?? null,
        expiresAt: getRefreshExpiryDate(),
      },
    });
  });

  const accessToken = signAccessToken(user);
  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken: newRefreshToken,
  };
}

export async function logout(db, rawRefreshToken, actorId, req) {
  const now = new Date();
  let revokedUserId = actorId ?? null;

  if (rawRefreshToken) {
    const tokenHash = hashToken(rawRefreshToken);
    const session = await db.session.findUnique({ where: { refreshTokenHash: tokenHash } });
    if (session && !session.revokedAt) {
      await db.session.update({
        where: { id: session.id },
        data: { revokedAt: now },
      });
      revokedUserId = revokedUserId ?? session.userId;
    }
  }

  if (revokedUserId) {
    await recordAuditLog(db, {
      actorId: revokedUserId,
      action: 'AUTH_LOGOUT',
      entityType: 'User',
      entityId: revokedUserId,
      req,
      statusCode: 200,
    });
  }
}

export async function logoutAll(db, userId, req) {
  const result = await db.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  await recordAuditLog(db, {
    actorId: userId,
    action: 'AUTH_LOGOUT_ALL',
    entityType: 'User',
    entityId: userId,
    req,
    statusCode: 200,
    metadata: { revokedCount: result.count },
  });

  return { revokedCount: result.count };
}

export async function changePassword(db, userId, { currentPassword, newPassword }, req) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt) {
    throw AppError.notFound('User not found');
  }

  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) {
    throw AppError.unauthorized('Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }

  const now = new Date();
  const newHash = await hashPassword(newPassword);

  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        passwordHash: newHash,
        passwordChangedAt: now,
      },
    });

    await tx.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
  });

  await recordAuditLog(db, {
    actorId: userId,
    action: 'AUTH_PASSWORD_CHANGED',
    entityType: 'User',
    entityId: userId,
    req,
    statusCode: 200,
  });
}

export async function getUserConsents(db, userId) {
  return db.consentLog.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function recordUserConsent(db, userId, payload, req) {
  const ctx = getRequestContext(req);
  const version = payload.version || env.DEFAULT_CONSENT_VERSION;

  const entry = await db.consentLog.create({
    data: {
      userId,
      purpose: payload.purpose,
      version,
      granted: payload.granted,
      ipAddress: ctx.ipAddress ?? null,
      userAgent: ctx.userAgent ?? null,
      metadata: payload.metadata ?? undefined,
    },
  });

  await recordAuditLog(db, {
    actorId: userId,
    action: payload.granted ? 'CONSENT_GRANTED' : 'CONSENT_WITHDRAWN',
    entityType: 'ConsentLog',
    entityId: entry.id,
    req,
    statusCode: 201,
    metadata: { purpose: payload.purpose, version, granted: payload.granted },
  });

  return entry;
}
