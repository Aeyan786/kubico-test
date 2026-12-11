import { AppError } from '../utils/http.js';

// Validates req.params and req.body against zod schemas and replaces them with
// the parsed result, so unknown fields (e.g. "role") are dropped.
const validate = (schemas) => (req, res, next) => {
  const details = [];

  for (const part of ['params', 'body']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (result.success) {
      req[part] = result.data;
    } else {
      for (const issue of result.error.issues) {
        details.push({ field: issue.path.join('.') || part, message: issue.message });
      }
    }
  }

  if (details.length) return next(new AppError(400, 'Validation failed', details));
  next();
};

export default validate;
