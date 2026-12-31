import { prisma as defaultPrisma } from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as rolesService from '../services/roles.service.js';

function getDb(req) {
  return req.app?.locals?.db || defaultPrisma;
}

export const listRoles = asyncHandler(async (req, res) => {
  const roles = await rolesService.listRoles(getDb(req));
  return sendSuccess(res, roles);
});

export const getRoleById = asyncHandler(async (req, res) => {
  const role = await rolesService.getRoleById(getDb(req), req.params.id);
  return sendSuccess(res, role);
});

export const createRole = asyncHandler(async (req, res) => {
  const role = await rolesService.createRole(getDb(req), req.body, req.user, req);
  return sendSuccess(res, role, 201);
});

export const updateRole = asyncHandler(async (req, res) => {
  const role = await rolesService.updateRole(getDb(req), req.params.id, req.body, req.user, req);
  return sendSuccess(res, role);
});

export const deleteRole = asyncHandler(async (req, res) => {
  const result = await rolesService.deleteRole(getDb(req), req.params.id, req.user, req);
  return sendSuccess(res, result);
});

export const listPermissions = asyncHandler(async (req, res) => {
  const permissions = await rolesService.listPermissions(getDb(req), req.query.module);
  return sendSuccess(res, permissions);
});
