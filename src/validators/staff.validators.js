import { z } from 'zod';
import {
  email,
  fullName,
  phone,
  idParams,
  hasAtLeastOneField,
  atLeastOneFieldMessage,
} from './common.js';

const staffFields = z.object({ full_name: fullName, email, phone });

export const create = { body: staffFields };

export const byId = { params: idParams };

export const update = {
  params: idParams,
  body: staffFields.partial().refine(hasAtLeastOneField, atLeastOneFieldMessage),
};

export const setStatus = {
  params: idParams,
  body: z.object({ is_active: z.boolean({ error: 'is_active must be true or false' }) }),
};
