import { isAuthError } from '@supabase/supabase-js';
import { AppError } from '../utils/http.js';

// Postgres / PostgREST error codes that are safe to report to the caller.
const DATABASE_ERRORS = {
  23505: [409, 'A record with these details already exists'],
  23503: [409, 'This record is linked to other records'],
  23514: [400, 'The data breaks a validation rule'],
  '22P02': [400, 'Invalid input format'],
  PGRST116: [404, 'Resource not found'],
};

// Supabase Auth error codes that are safe to report to the caller.
const AUTH_ERRORS = {
  email_exists: [409, 'A user with this email already exists'],
  user_already_exists: [409, 'A user with this email already exists'],
  email_address_invalid: [400, 'This email address cannot be used'],
  over_email_send_rate_limit: [429, 'Too many emails have been sent. Please try again later'],
  over_request_rate_limit: [429, 'Too many requests. Please try again later'],
  same_password: [400, 'New password must be different from the current password'],
  user_not_found: [404, 'User not found'],
};

export const notFound = (req, res, next) => next(new AppError(404, 'Route not found'));

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let status = 500;
  let message = 'Internal server error';
  let details;

  if (err instanceof AppError) {
    status = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  } else if (err.expose && err.status < 500) {
    // Errors raised by Express/body-parser that are meant for the client.
    status = err.status;
    message = err.message;
  } else if (isAuthError(err) && err.code === 'weak_password') {
    status = 400;
    message = err.message;
  } else if (isAuthError(err) && AUTH_ERRORS[err.code]) {
    [status, message] = AUTH_ERRORS[err.code];
  } else if (err.code && DATABASE_ERRORS[err.code]) {
    [status, message] = DATABASE_ERRORS[err.code];
  }

  if (status >= 500) console.error(err);

  res.status(status).json({ success: false, error: { message, ...(details && { details }) } });
};
