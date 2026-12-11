import { z } from 'zod';
import { email, password } from './common.js';

const portal = z.enum(['studio', 'my-kubico'], {
  error: "portal must be 'studio' or 'my-kubico'",
});

const requiredString = (label) => z.string({ error: `${label} is required` }).min(1, `${label} is required`);

export const login = {
  body: z.object({ email, password: requiredString('Password'), portal }),
};

export const refresh = {
  body: z.object({ refresh_token: requiredString('refresh_token') }),
};

export const forgotPassword = {
  body: z.object({ email, portal }),
};

export const resetPassword = {
  body: z.object({ access_token: requiredString('access_token'), password }),
};

export const changePassword = {
  body: z
    .object({ current_password: requiredString('Current password'), new_password: password })
    .refine((data) => data.current_password !== data.new_password, {
      error: 'New password must be different from the current password',
      path: ['new_password'],
    }),
};
