import { prisma as defaultPrisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  REFRESH_COOKIE_NAME,
  getRefreshCookieOptions,
  sanitizeUser,
} from '../utils/security.js';
import * as authService from '../services/auth.service.js';

function getDb(req) {
  return req.app?.locals?.db || defaultPrisma;
}

function getClearCookieOptions() {
  const { maxAge: _maxAge, ...options } = getRefreshCookieOptions();
  return options;
}

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerApplicant(getDb(req), req.body, req);
  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
  return sendSuccess(
    res,
    {
      user: result.user,
      accessToken: result.accessToken,
      tokenType: 'Bearer',
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    },
    201
  );
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(getDb(req), req.body, req);
  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
  return sendSuccess(res, {
    user: result.user,
    accessToken: result.accessToken,
    tokenType: 'Bearer',
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
  const result = await authService.refreshSession(getDb(req), rawToken, req);
  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
  return sendSuccess(res, {
    user: result.user,
    accessToken: result.accessToken,
    tokenType: 'Bearer',
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
  await authService.logout(getDb(req), rawToken, req.user?.id, req);
  res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
  return sendSuccess(res, { message: 'Logged out successfully' });
});

export const logoutAll = asyncHandler(async (req, res) => {
  const result = await authService.logoutAll(getDb(req), req.user.id, req);
  res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
  return sendSuccess(res, result);
});

export const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: sanitizeUser(req.user.raw) });
});

export const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(getDb(req), req.user.id, req.body, req);
  res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
  return sendSuccess(res, { message: 'Password updated. Please log in again.' });
});

export const getConsents = asyncHandler(async (req, res) => {
  const consents = await authService.getUserConsents(getDb(req), req.user.id);
  return sendSuccess(res, consents);
});

export const recordConsent = asyncHandler(async (req, res) => {
  const entry = await authService.recordUserConsent(getDb(req), req.user.id, req.body, req);
  return sendSuccess(res, entry, 201);
});
