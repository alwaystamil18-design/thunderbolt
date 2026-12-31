import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const REFRESH_COOKIE_NAME = 'college_erp_rt';

export async function hashPassword(password) {
  return bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role.name,
      typ: 'access',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );
}

export function verifyAccessToken(token) {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  if (!payload || typeof payload !== 'object' || payload.typ !== 'access' || !payload.sub) {
    throw new Error('Invalid access token payload');
  }
  return payload;
}

export function generateRefreshToken() {
  return crypto.randomBytes(48).toString('base64url');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function getRefreshExpiryDate() {
  const ms = env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000;
  return new Date(Date.now() + ms);
}

export function getRefreshCookieOptions() {
  const options = {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.COOKIE_SAME_SITE,
    path: `${env.API_PREFIX}/auth`,
    maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  };
  if (env.COOKIE_DOMAIN) {
    options.domain = env.COOKIE_DOMAIN;
  }
  return options;
}

export function sanitizeUser(user) {
  if (!user) return null;
  const permissions = Array.isArray(user.role?.permissions)
    ? user.role.permissions.map((rp) => (typeof rp === 'string' ? rp : rp.permission?.key)).filter(Boolean)
    : [];

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone ?? null,
    isActive: user.isActive,
    isEmailVerified: user.isEmailVerified,
    lastLoginAt: user.lastLoginAt ?? null,
    consentAcceptedAt: user.consentAcceptedAt ?? null,
    consentVersion: user.consentVersion ?? null,
    role: user.role
      ? {
          id: user.role.id,
          name: user.role.name,
          description: user.role.description ?? null,
        }
      : null,
    permissions,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
