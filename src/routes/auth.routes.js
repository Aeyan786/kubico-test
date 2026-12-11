import express from 'express';
import rateLimit from 'express-rate-limit';
import * as auth from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as schemas from '../validators/auth.validators.js';

const router = express.Router();

// Per-IP limits (15-minute window) against password guessing and email flooding.
// For login and password change only failed attempts count.
const limit = (max, options = {}) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-8', 
    legacyHeaders: false,
    message: { success: false, error: { message: 'Too many attempts. Please try again later' } },
    ...options,
  });

router.post('/login', limit(10, { skipSuccessfulRequests: true }), validate(schemas.login), auth.login);
router.post('/refresh', validate(schemas.refresh), auth.refresh);
router.post('/forgot-password', limit(5), validate(schemas.forgotPassword), auth.forgotPassword);
router.post('/reset-password', limit(10), validate(schemas.resetPassword), auth.resetPassword);

router.post('/logout', authenticate, auth.logout);
router.get('/me', authenticate, auth.me);
router.patch(
  '/password',
  limit(10, { skipSuccessfulRequests: true }),
  authenticate,
  validate(schemas.changePassword),
  auth.changePassword,
);

export default router;
