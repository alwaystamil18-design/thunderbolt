import { z } from 'zod';
import { passwordSchema } from './auth.validator.js';

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid UUID identifier'),
});

export const listUsersSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(120).optional(),
    role: z.string().trim().max(60).optional(),
    isActive: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => (v === undefined ? undefined : v === 'true')),
    sortBy: z.enum(['createdAt', 'fullName', 'email', 'lastLoginAt']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  }),
};

export const getUserSchema = {
  params: uuidParamSchema,
};

export const createUserSchema = {
  body: z
    .object({
      email: z.string().trim().toLowerCase().email().max(255),
      password: passwordSchema,
      fullName: z.string().trim().min(2).max(150),
      phone: z
        .string()
        .trim()
        .regex(/^[0-9+\-\s()]{7,25}$/, 'Invalid phone number')
        .optional()
        .nullable(),
      roleId: z.string().uuid('Valid roleId is required'),
      isActive: z.boolean().optional().default(true),
      isEmailVerified: z.boolean().optional().default(true),
    })
    .strict(),
};

export const updateUserSchema = {
  params: uuidParamSchema,
  body: z
    .object({
      fullName: z.string().trim().min(2).max(150).optional(),
      phone: z
        .string()
        .trim()
        .regex(/^[0-9+\-\s()]{7,25}$/, 'Invalid phone number')
        .optional()
        .nullable(),
      roleId: z.string().uuid().optional(),
      isActive: z.boolean().optional(),
      isEmailVerified: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const resetUserPasswordSchema = {
  params: uuidParamSchema,
  body: z
    .object({
      newPassword: passwordSchema,
    })
    .strict(),
};
