import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/errors.js';
import { sendError } from '../utils/response.js';

export function notFoundHandler(req, res) {
  return sendError(
    res,
    404,
    'ROUTE_NOT_FOUND',
    `Cannot ${req.method} ${req.originalUrl}`,
    undefined,
    req.id
  );
}

export function errorHandler(err, req, res, _next) {
  let statusCode = 500;
  let code = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected error occurred';
  let details;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'root',
      message: issue.message,
    }));
  } else if (err?.code === 'P2002') {
    statusCode = 409;
    code = 'UNIQUE_CONSTRAINT_VIOLATION';
    const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field';
    message = `A record with this ${target} already exists`;
  } else if (err?.code === 'P2025') {
    statusCode = 404;
    code = 'NOT_FOUND';
    message = 'Requested record was not found';
  } else if (err?.code === 'P2003') {
    statusCode = 400;
    code = 'FOREIGN_KEY_VIOLATION';
    message = 'Referenced record does not exist or is in use';
  } else if (err?.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Request body contains invalid JSON';
  } else if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_INVALID';
    message = 'Invalid or expired authentication token';
  }

  if (statusCode >= 500) {
    logger.error('Unhandled request error', {
      requestId: req.id,
      method: req.method,
      path: req.originalUrl,
      name: err?.name,
      message: err?.message,
      stack: env.isProd ? undefined : err?.stack,
    });
  } else if (!env.isTest) {
    logger.warn('Operational request error', {
      requestId: req.id,
      statusCode,
      code,
      method: req.method,
      path: req.originalUrl,
      message,
    });
  }

  return sendError(
    res,
    statusCode,
    code,
    statusCode >= 500 && env.isProd ? 'An unexpected error occurred' : message,
    details,
    req.id
  );
}
