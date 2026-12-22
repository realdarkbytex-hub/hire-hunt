import { z } from 'zod';

export const APPLICATION_STATUS_VALUES = [
  'saved',
  'applied',
  'interview',
  'offer',
  'rejected',
] as const;

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20, 'This reset link is invalid or has expired').max(200),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const createApplicationSchema = z.object({
  jobId: z.string().trim().min(1, 'jobId is required'),
  jobSlug: z.string().trim().min(1, 'jobSlug is required'),
  jobTitle: z.string().trim().max(300).optional(),
  company: z.string().trim().max(200).optional(),
  status: z.enum(APPLICATION_STATUS_VALUES).default('saved'),
  notes: z.string().max(5000).default(''),
  appliedAt: z.string().datetime().optional(),
  interviewDates: z.array(z.string()).optional(),
  offerDetails: z.string().max(2000).optional(),
});

export const updateApplicationSchema = z.object({
  status: z.enum(APPLICATION_STATUS_VALUES).optional(),
  notes: z.string().max(5000).optional(),
  interviewDates: z.array(z.string()).optional(),
  offerDetails: z.string().max(2000).nullable().optional(),
});

export const syncApplicationsSchema = z.object({
  applications: z.array(createApplicationSchema).max(200),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
export type SyncApplicationsInput = z.infer<typeof syncApplicationsSchema>;
