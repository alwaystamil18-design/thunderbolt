import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function validate(schemas = {}) {
  return function validationMiddleware(req, _res, next) {
    try {
      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      return next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.issues.map((issue) => ({
          field: issue.path.join('.') || 'root',
          message: issue.message,
          code: issue.code,
        }));
        return next(AppError.badRequest('Validation failed', details, 'VALIDATION_ERROR'));
      }
      return next(err);
    }
  };
}
