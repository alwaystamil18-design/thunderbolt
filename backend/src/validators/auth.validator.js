import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must be at most 128 characters long')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Password must contain at least one digit')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

export const registerSchema = {
  body: z
    .object({
      email: z.string().trim().toLowerCase().email('Valid email is required').max(255),
      password: passwordSchema,
      fullName: z.string().trim().min(2, 'Full name is required').max(150),
      phone: z
        .preprocess(
          (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
          z
            .string()
            .trim()
            .regex(/^[0-9+\-\s()]{7,25}$/, 'Invalid phone number')
            .optional()
        ),
      consentAccepted: z.literal(true, {
        errorMap: () => ({
          message: 'You must accept the privacy notice and data processing consent (DPDP Act 2023)',
        }),
      }),
      consentVersion: z.string().trim().min(1).max(30).optional(),
    })
    .strict(),
};

export const loginSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().email('Valid email is required'),
    password: z.string().min(1, 'Password is required').max(128),
  }),
};

export const refreshSchema = {
  body: z
    .object({
      refreshToken: z.string().min(1).optional(),
    })
    .optional(),
};

export const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z.string().min(1, 'Current password is required'),
      newPassword: passwordSchema,
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: 'New password must be different from current password',
      path: ['newPassword'],
    }),
};

export const recordConsentSchema = {
  body: z.object({
    purpose: z.string().trim().min(2).max(100),
    version: z.string().trim().min(1).max(30).optional(),
    granted: z.boolean(),
    metadata: z.record(z.unknown()).optional(),
  }),
};

export { passwordSchema };
