import { Router } from 'express';
import * as usersController from '../controllers/users.controller.js';
import { authenticate, requirePermissions } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createUserSchema,
  getUserSchema,
  listUsersSchema,
  resetUserPasswordSchema,
  updateUserSchema,
} from '../validators/users.validator.js';

const router = Router();

router.use(authenticate);

router.get('/', requirePermissions('users:read'), validate(listUsersSchema), usersController.list);
router.get('/:id', requirePermissions('users:read'), validate(getUserSchema), usersController.getById);
router.post('/', requirePermissions('users:create'), validate(createUserSchema), usersController.create);
router.patch('/:id', requirePermissions('users:update'), validate(updateUserSchema), usersController.update);
router.delete('/:id', requirePermissions('users:delete'), validate(getUserSchema), usersController.remove);
router.post(
  '/:id/reset-password',
  requirePermissions('users:reset_password'),
  validate(resetUserPasswordSchema),
  usersController.resetPassword
);
router.post(
  '/:id/revoke-sessions',
  requirePermissions('users:revoke_sessions'),
  validate(getUserSchema),
  usersController.revokeSessions
);

export default router;
