import { AppError } from '../utils/errors.js';
import { recordAuditLog } from './audit.service.js';

function formatRole(role) {
  return {
    id: role.id,
    name: role.name,
    description: role.description ?? null,
    isSystem: role.isSystem,
    permissions: (role.permissions || [])
      .map((rp) => (typeof rp === 'string' ? rp : rp.permission?.key))
      .filter(Boolean)
      .sort(),
    userCount: role._count?.users ?? 0,
    createdAt: role.createdAt,
    updatedAt: role.updatedAt,
  };
}

export async function listRoles(db) {
  const roles = await db.role.findMany({
    orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { users: { where: { deletedAt: null } } } },
    },
  });
  return roles.map(formatRole);
}

export async function getRoleById(db, id) {
  const role = await db.role.findUnique({
    where: { id },
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { users: { where: { deletedAt: null } } } },
    },
  });
  if (!role) {
    throw AppError.notFound('Role not found');
  }
  return formatRole(role);
}

async function resolvePermissions(db, permissionKeys) {
  const uniqueKeys = [...new Set(permissionKeys)];
  if (uniqueKeys.length === 0) return [];

  const found = await db.permission.findMany({
    where: { key: { in: uniqueKeys } },
  });

  if (found.length !== uniqueKeys.length) {
    const foundKeys = new Set(found.map((p) => p.key));
    const unknown = uniqueKeys.filter((k) => !foundKeys.has(k));
    throw AppError.badRequest(
      `Unknown permission key(s): ${unknown.join(', ')}`,
      { unknownPermissions: unknown },
      'INVALID_PERMISSIONS'
    );
  }
  return found;
}

export async function createRole(db, payload, actor, req) {
  const existing = await db.role.findUnique({ where: { name: payload.name } });
  if (existing) {
    throw AppError.conflict(`Role "${payload.name}" already exists`, 'ROLE_EXISTS');
  }

  const permissions = await resolvePermissions(db, payload.permissionKeys || []);

  const created = await db.role.create({
    data: {
      name: payload.name,
      description: payload.description ?? null,
      isSystem: false,
      permissions: {
        create: permissions.map((p) => ({ permissionId: p.id })),
      },
    },
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { users: { where: { deletedAt: null } } } },
    },
  });

  await recordAuditLog(db, {
    actorId: actor.id,
    action: 'ROLE_CREATE',
    entityType: 'Role',
    entityId: created.id,
    req,
    statusCode: 201,
    metadata: { name: created.name, permissions: permissions.map((p) => p.key) },
  });

  return formatRole(created);
}

export async function updateRole(db, id, payload, actor, req) {
  const existing = await db.role.findUnique({
    where: { id },
    include: {
      permissions: { include: { permission: true } },
    },
  });

  if (!existing) {
    throw AppError.notFound('Role not found');
  }

  let resolvedPermissions = null;
  if (payload.permissionKeys !== undefined) {
    if (existing.name === 'SUPER_ADMIN') {
      throw AppError.badRequest(
        'Permissions for the SUPER_ADMIN role cannot be modified',
        undefined,
        'PROTECTED_ROLE'
      );
    }
    resolvedPermissions = await resolvePermissions(db, payload.permissionKeys);
  }

  const updated = await db.$transaction(async (tx) => {
    if (resolvedPermissions !== null) {
      await tx.rolePermission.deleteMany({ where: { roleId: id } });
      if (resolvedPermissions.length > 0) {
        await tx.rolePermission.createMany({
          data: resolvedPermissions.map((p) => ({ roleId: id, permissionId: p.id })),
        });
      }
    }

    return tx.role.update({
      where: { id },
      data: {
        ...(payload.description !== undefined ? { description: payload.description } : {}),
      },
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: { where: { deletedAt: null } } } },
      },
    });
  });

  await recordAuditLog(db, {
    actorId: actor.id,
    action: 'ROLE_UPDATE',
    entityType: 'Role',
    entityId: id,
    req,
    statusCode: 200,
    changes: {
      before: {
        description: existing.description,
        permissions: existing.permissions.map((rp) => rp.permission.key).sort(),
      },
      after: {
        description: updated.description,
        permissions: updated.permissions.map((rp) => rp.permission.key).sort(),
      },
    },
  });

  return formatRole(updated);
}

export async function deleteRole(db, id, actor, req) {
  const role = await db.role.findUnique({
    where: { id },
    include: { _count: { select: { users: true } } },
  });

  if (!role) {
    throw AppError.notFound('Role not found');
  }

  if (role.isSystem) {
    throw AppError.badRequest('System roles cannot be deleted', undefined, 'PROTECTED_ROLE');
  }

  if (role._count.users > 0) {
    throw AppError.conflict(
      'Cannot delete a role that is still assigned to users',
      'ROLE_IN_USE'
    );
  }

  await db.role.delete({ where: { id } });

  await recordAuditLog(db, {
    actorId: actor.id,
    action: 'ROLE_DELETE',
    entityType: 'Role',
    entityId: id,
    req,
    statusCode: 200,
    metadata: { name: role.name },
  });

  return { id, deleted: true };
}

export async function listPermissions(db, moduleFilter) {
  const where = moduleFilter ? { module: moduleFilter } : {};
  return db.permission.findMany({
    where,
    orderBy: [{ module: 'asc' }, { key: 'asc' }],
  });
}
