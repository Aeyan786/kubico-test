import { z } from 'zod';

export const email = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Enter a valid email address' }).max(254));

export const fullName = z
  .string({ error: 'Full name is required' })
  .trim()
  .min(2, 'Full name must be at least 2 characters')
  .max(120, 'Full name must be at most 120 characters');

export const phone = z
  .string({ error: 'Phone number is required' })
  .trim()
  .regex(/^\+?[0-9\s\-()]{7,20}$/, 'Enter a valid phone number');

// 72 bytes is the bcrypt limit Supabase Auth hashes with.
export const password = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters');

export const isoDate = z.iso.date({ error: 'Use the YYYY-MM-DD date format' });

export const idParams = z.object({ id: z.uuid({ error: 'Invalid id' }) });

export const hasAtLeastOneField = (data) => Object.values(data).some((value) => value !== undefined);
export const atLeastOneFieldMessage = { error: 'Provide at least one field to update' };
