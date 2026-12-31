import { prisma as defaultPrisma } from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as usersService from '../services/users.service.js';

function getDb(req) {
  return req.app?.locals?.db || defaultPrisma;
}

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await usersService.listUsers(getDb(req), req.query);
  return sendSuccess(res, items, 200, meta);
});

export const getById = asyncHandler(async (req, res) => {
  const user = await usersService.getUserById(getDb(req), req.params.id);
  return sendSuccess(res, user);
});

export const create = asyncHandler(async (req, res) => {
  const user = await usersService.createUser(getDb(req), req.body, req.user, req);
  return sendSuccess(res, user, 201);
});

export const update = asyncHandler(async (req, res) => {
  const user = await usersService.updateUser(getDb(req), req.params.id, req.body, req.user, req);
  return sendSuccess(res, user);
});

export const remove = asyncHandler(async (req, res) => {
  const result = await usersService.deleteUser(getDb(req), req.params.id, req.user, req);
  return sendSuccess(res, result);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await usersService.adminResetPassword(
    getDb(req),
    req.params.id,
    req.body.newPassword,
    req.user,
    req
  );
  return sendSuccess(res, result);
});

export const revokeSessions = asyncHandler(async (req, res) => {
  const result = await usersService.revokeUserSessions(getDb(req), req.params.id, req.user, req);
  return sendSuccess(res, result);
});
