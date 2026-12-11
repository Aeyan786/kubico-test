import { z } from 'zod';
import {
  email,
  fullName,
  phone,
  isoDate,
  idParams,
  hasAtLeastOneField,
  atLeastOneFieldMessage,
} from './common.js';

const PROJECT_STATUSES = ['upcoming', 'in_progress', 'on_hold', 'completed'];

const projectFields = z.object({
  name: z
    .string({ error: 'Project name is required' })
    .trim()
    .min(2, 'Project name must be at least 2 characters')
    .max(200, 'Project name must be at most 200 characters'),
  location: z
    .string({ error: 'Location is required' })
    .trim()
    .min(2, 'Location must be at least 2 characters')
    .max(300, 'Location must be at most 300 characters'),
  start_date: isoDate,
  end_date: isoDate,
  status: z.enum(PROJECT_STATUSES, { error: `status must be one of: ${PROJECT_STATUSES.join(', ')}` }),
});

// ISO dates (YYYY-MM-DD) compare correctly as strings.
const datesInOrder = (data) => !data.start_date || !data.end_date || data.end_date >= data.start_date;
const datesInOrderMessage = {
  error: 'end_date must be on or after start_date',
  path: ['end_date'],
  // Also run when other fields are invalid, as long as both dates parsed,
  // so every error is reported at once.
  when: ({ value, issues }) =>
    value !== null &&
    typeof value === 'object' &&
    !issues.some((issue) => ['start_date', 'end_date'].includes(issue.path?.[0])),
};

export const create = {
  body: projectFields
    .extend({
      status: projectFields.shape.status.optional(),
      client_name: fullName,
      client_email: email,
      client_phone: phone,
    })
    .refine(datesInOrder, datesInOrderMessage),
};

export const byId = { params: idParams };

export const update = {
  params: idParams,
  body: projectFields
    .partial()
    .refine(hasAtLeastOneField, atLeastOneFieldMessage)
    .refine(datesInOrder, datesInOrderMessage),
};
