import { z } from 'zod';
import { uuidParamSchema } from './users.validator.js';

const roleNameSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z][A-Z0-9_]{1,59}$/, 'Role name must use uppercase letters, numbers, and underscores');

export const roleIdSchema = {
  params: uuidParamSchema,
};

export const createRoleSchema = {
  body: z
    .object({
      name: roleNameSchema,
      description: z.string().trim().max(255).optional().nullable(),
      permissionKeys: z.array(z.string().trim().min(1).max(100)).default([]),
    })
    .strict(),
};

export const updateRoleSchema = {
  params: uuidParamSchema,
  body: z
    .object({
      description: z.string().trim().max(255).optional().nullable(),
      permissionKeys: z.array(z.string().trim().min(1).max(100)).optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const listPermissionsSchema = {
  query: z.object({
    module: z.string().trim().max(60).optional(),
  }),
};
