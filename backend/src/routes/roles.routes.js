import { Router } from 'express';
import * as rolesController from '../controllers/roles.controller.js';
import { authenticate, requirePermissions } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createRoleSchema,
  listPermissionsSchema,
  roleIdSchema,
  updateRoleSchema,
} from '../validators/roles.validator.js';

const rolesRouter = Router();
rolesRouter.use(authenticate);

rolesRouter.get('/', requirePermissions('roles:read'), rolesController.listRoles);
rolesRouter.get('/:id', requirePermissions('roles:read'), validate(roleIdSchema), rolesController.getRoleById);
rolesRouter.post('/', requirePermissions('roles:manage'), validate(createRoleSchema), rolesController.createRole);
rolesRouter.patch('/:id', requirePermissions('roles:manage'), validate(updateRoleSchema), rolesController.updateRole);
rolesRouter.delete('/:id', requirePermissions('roles:manage'), validate(roleIdSchema), rolesController.deleteRole);

const permissionsRouter = Router();
permissionsRouter.use(authenticate);
permissionsRouter.get(
  '/',
  requirePermissions('roles:read'),
  validate(listPermissionsSchema),
  rolesController.listPermissions
);

export { rolesRouter, permissionsRouter };
