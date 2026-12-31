import { prisma as defaultPrisma } from '../config/prisma.js';
import { AppError } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/security.js';

function getDb(req) {
  return req.app?.locals?.db || defaultPrisma;
}

export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw AppError.unauthorized('Missing or malformed Authorization header');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw AppError.unauthorized('Access token is required');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw AppError.unauthorized('Invalid or expired access token', 'TOKEN_INVALID');
    }

    const db = getDb(req);
    const user = await db.user.findUnique({
      where: { id: payload.sub },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (!user || user.deletedAt) {
      throw AppError.unauthorized('User account no longer exists', 'USER_NOT_FOUND');
    }

    if (!user.isActive) {
      throw AppError.forbidden('User account is deactivated', 'ACCOUNT_DISABLED');
    }

    // Invalidate tokens issued before a password change
    if (user.passwordChangedAt && payload.iat) {
      const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (payload.iat < changedAtSeconds) {
        throw AppError.unauthorized('Session invalidated by password change. Please log in again.', 'TOKEN_REVOKED');
      }
    }

    const permissions = new Set(
      (user.role?.permissions || [])
        .map((rp) => (typeof rp === 'string' ? rp : rp.permission?.key))
        .filter(Boolean)
    );

    req.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role.name,
      roleId: user.roleId,
      permissions,
      raw: user,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

export function authorizeRoles(...allowedRoles) {
  const allowed = new Set(allowedRoles);
  return function roleGuard(req, _res, next) {
    if (!req.user) {
      return next(AppError.unauthorized());
    }
    if (!allowed.has(req.user.role)) {
      return next(AppError.forbidden('Insufficient role privileges'));
    }
    return next();
  };
}

export function requirePermissions(...requiredPermissions) {
  return function permissionGuard(req, _res, next) {
    if (!req.user) {
      return next(AppError.unauthorized());
    }
    if (req.user.role === 'SUPER_ADMIN') {
      return next();
    }
    const missing = requiredPermissions.filter((perm) => !req.user.permissions.has(perm));
    if (missing.length > 0) {
      return next(
        AppError.forbidden(
          `Missing required permission(s): ${missing.join(', ')}`,
          'INSUFFICIENT_PERMISSIONS'
        )
      );
    }
    return next();
  };
}
