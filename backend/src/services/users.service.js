import { AppError } from '../utils/errors.js';
import { buildPaginationMeta, getSkipTake } from '../utils/pagination.js';
import { hashPassword, sanitizeUser } from '../utils/security.js';
import { recordAuditLog } from './audit.service.js';

const USER_INCLUDE = {
  role: {
    include: {
      permissions: {
        include: { permission: true },
      },
    },
  },
};

export async function listUsers(db, query) {
  const { page, limit, skip, take } = getSkipTake(query);
  const where = { deletedAt: null };

  if (query.isActive !== undefined) {
    where.isActive = query.isActive;
  }

  if (query.role) {
    where.role = { name: query.role.toUpperCase() };
  }

  if (query.search) {
    where.OR = [
      { email: { contains: query.search, mode: 'insensitive' } },
      { fullName: { contains: query.search, mode: 'insensitive' } },
      { phone: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const orderBy = { [query.sortBy]: query.sortOrder };

  const [users, total] = await Promise.all([
    db.user.findMany({
      where,
      skip,
      take,
      orderBy,
      include: USER_INCLUDE,
    }),
    db.user.count({ where }),
  ]);

  return {
    items: users.map(sanitizeUser),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getUserById(db, id) {
  const user = await db.user.findFirst({
    where: { id, deletedAt: null },
    include: {
      ...USER_INCLUDE,
      _count: {
        select: {
          sessions: { where: { revokedAt: null, expiresAt: { gt: new Date() } } },
          consentLogs: true,
        },
      },
    },
  });

  if (!user) {
    throw AppError.notFound('User not found');
  }

  return {
    ...sanitizeUser(user),
    activeSessions: user._count?.sessions ?? 0,
    consentRecordsCount: user._count?.consentLogs ?? 0,
  };
}

export async function createUser(db, payload, actor, req) {
  const existing = await db.user.findUnique({ where: { email: payload.email } });
  if (existing) {
    throw AppError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  }

  const role = await db.role.findUnique({ where: { id: payload.roleId } });
  if (!role) {
    throw AppError.badRequest('Specified role does not exist', undefined, 'INVALID_ROLE');
  }

  if (role.name === 'SUPER_ADMIN' && actor.role !== 'SUPER_ADMIN') {
    throw AppError.forbidden('Only a SUPER_ADMIN can create another SUPER_ADMIN account');
  }

  const passwordHash = await hashPassword(payload.password);

  const created = await db.user.create({
    data: {
      email: payload.email,
      passwordHash,
      fullName: payload.fullName,
      phone: payload.phone ?? null,
      roleId: role.id,
      isActive: payload.isActive ?? true,
      isEmailVerified: payload.isEmailVerified ?? true,
      createdById: actor.id,
    },
    include: USER_INCLUDE,
  });

  await recordAuditLog(db, {
    actorId: actor.id,
    action: 'USER_CREATE',
    entityType: 'User',
    entityId: created.id,
    req,
    statusCode: 201,
    metadata: { email: created.email, role: role.name },
  });

  return sanitizeUser(created);
}

export async function updateUser(db, id, payload, actor, req) {
  const target = await db.user.findFirst({
    where: { id, deletedAt: null },
    include: USER_INCLUDE,
  });

  if (!target) {
    throw AppError.notFound('User not found');
  }

  if (target.role.name === 'SUPER_ADMIN' && actor.role !== 'SUPER_ADMIN') {
    throw AppError.forbidden('Only a SUPER_ADMIN can modify a SUPER_ADMIN account');
  }

  if (payload.isActive === false && target.id === actor.id) {
    throw AppError.badRequest('You cannot deactivate your own account', undefined, 'SELF_DEACTIVATION');
  }

  let newRole = null;
  if (payload.roleId && payload.roleId !== target.roleId) {
    newRole = await db.role.findUnique({ where: { id: payload.roleId } });
    if (!newRole) {
      throw AppError.badRequest('Specified role does not exist', undefined, 'INVALID_ROLE');
    }
    if (newRole.name === 'SUPER_ADMIN' && actor.role !== 'SUPER_ADMIN') {
      throw AppError.forbidden('Only a SUPER_ADMIN can assign the SUPER_ADMIN role');
    }
    if (target.id === actor.id && target.role.name === 'SUPER_ADMIN' && newRole.name !== 'SUPER_ADMIN') {
      throw AppError.badRequest('SUPER_ADMIN cannot demote their own account');
    }
  }

  const updateData = {};
  if (payload.fullName !== undefined) updateData.fullName = payload.fullName;
  if (payload.phone !== undefined) updateData.phone = payload.phone;
  if (payload.roleId !== undefined) updateData.roleId = payload.roleId;
  if (payload.isActive !== undefined) updateData.isActive = payload.isActive;
  if (payload.isEmailVerified !== undefined) updateData.isEmailVerified = payload.isEmailVerified;

  const updated = await db.$transaction(async (tx) => {
    const row = await tx.user.update({
      where: { id },
      data: updateData,
      include: USER_INCLUDE,
    });

    if (payload.isActive === false) {
      await tx.session.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return row;
  });

  await recordAuditLog(db, {
    actorId: actor.id,
    action: 'USER_UPDATE',
    entityType: 'User',
    entityId: id,
    req,
    statusCode: 200,
    changes: {
      before: {
        fullName: target.fullName,
        phone: target.phone,
        isActive: target.isActive,
        isEmailVerified: target.isEmailVerified,
        role: target.role.name,
      },
      after: {
        fullName: updated.fullName,
        phone: updated.phone,
        isActive: updated.isActive,
        isEmailVerified: updated.isEmailVerified,
        role: updated.role.name,
      },
    },
  });

  return sanitizeUser(updated);
}

export async function deleteUser(db, id, actor, req) {
  const target = await db.user.findFirst({
    where: { id, deletedAt: null },
    include: { role: true },
  });

  if (!target) {
    throw AppError.notFound('User not found');
  }

  if (target.id === actor.id) {
    throw AppError.badRequest('You cannot delete your own account', undefined, 'SELF_DELETE');
  }

  if (target.role.name === 'SUPER_ADMIN' && actor.role !== 'SUPER_ADMIN') {
    throw AppError.forbidden('Only a SUPER_ADMIN can delete a SUPER_ADMIN account');
  }

  const now = new Date();
  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: { isActive: false, deletedAt: now },
    });
    await tx.session.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: now },
    });
  });

  await recordAuditLog(db, {
    actorId: actor.id,
    action: 'USER_DELETE',
    entityType: 'User',
    entityId: id,
    req,
    statusCode: 200,
    metadata: { email: target.email, role: target.role.name },
  });

  return { id, deleted: true };
}

export async function adminResetPassword(db, id, newPassword, actor, req) {
  const target = await db.user.findFirst({
    where: { id, deletedAt: null },
    include: { role: true },
  });

  if (!target) {
    throw AppError.notFound('User not found');
  }

  if (target.role.name === 'SUPER_ADMIN' && actor.role !== 'SUPER_ADMIN') {
    throw AppError.forbidden('Only a SUPER_ADMIN can reset a SUPER_ADMIN password');
  }

  const now = new Date();
  const passwordHash = await hashPassword(newPassword);

  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: {
        passwordHash,
        passwordChangedAt: now,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });
    await tx.session.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: now },
    });
  });

  await recordAuditLog(db, {
    actorId: actor.id,
    action: 'USER_PASSWORD_RESET',
    entityType: 'User',
    entityId: id,
    req,
    statusCode: 200,
  });

  return { id, reset: true };
}

export async function revokeUserSessions(db, id, actor, req) {
  const target = await db.user.findFirst({
    where: { id, deletedAt: null },
    include: { role: true },
  });

  if (!target) {
    throw AppError.notFound('User not found');
  }

  if (target.role.name === 'SUPER_ADMIN' && actor.role !== 'SUPER_ADMIN') {
    throw AppError.forbidden('Only a SUPER_ADMIN can revoke sessions of a SUPER_ADMIN');
  }

  const result = await db.session.updateMany({
    where: { userId: id, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  await recordAuditLog(db, {
    actorId: actor.id,
    action: 'USER_SESSIONS_REVOKED',
    entityType: 'User',
    entityId: id,
    req,
    statusCode: 200,
    metadata: { revokedCount: result.count },
  });

  return { id, revokedCount: result.count };
}
