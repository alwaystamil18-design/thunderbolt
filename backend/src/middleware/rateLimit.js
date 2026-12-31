import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { sendError } from '../utils/response.js';

function createRateLimitHandler(message) {
  return (req, res) => {
    sendError(res, 429, 'RATE_LIMITED', message, undefined, req.id);
  };
}

export const apiRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  handler: createRateLimitHandler('Too many requests from this IP. Please try again later.'),
});

export const authRateLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  handler: createRateLimitHandler('Too many authentication attempts. Please wait and try again.'),
});
