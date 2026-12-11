import { z } from 'zod';
import {
  email,
  fullName,
  phone,
  idParams,
  hasAtLeastOneField,
  atLeastOneFieldMessage,
} from './common.js';

const clientFields = z.object({ full_name: fullName, email, phone });

export const create = { body: clientFields };

export const byId = { params: idParams };

export const update = {
  params: idParams,
  body: clientFields.partial().refine(hasAtLeastOneField, atLeastOneFieldMessage),
};
