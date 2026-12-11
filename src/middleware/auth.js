import { createUserClient } from '../config/supabase.js';
import * as accountModel from '../models/account.model.js';
import * as profileModel from '../models/profile.model.js';
import * as clientModel from '../models/client.model.js';
import { AppError } from '../utils/http.js';

// Verifies the Bearer token with Supabase Auth and loads the caller's profile.
export const authenticate = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError(401, 'Authentication required');

  const user = await accountModel.getUserByToken(token);
  if (!user) throw new AppError(401, 'Invalid or expired session');

  const profile = await profileModel.findById(user.id);
  if (!profile) throw new AppError(403, 'This account is not set up for Kubico');
  if (!profile.is_active) throw new AppError(403, 'This account has been deactivated');

  req.user = user;
  req.profile = profile;
  req.accessToken = token;
  next();
};

// Allows the request only for the given roles. Use after authenticate.
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.profile || !roles.includes(req.profile.role)) {
      return next(new AppError(403, 'You do not have permission to perform this action'));
    }
    next();
  };

// My Kubico: gives the request a database client that runs as the signed-in
// client (so RLS applies) and loads their client record.
export const loadClientContext = async (req, res, next) => {
  const db = createUserClient(req.accessToken);
  const client = await clientModel.findOwn(db, req.user.id);
  if (!client) throw new AppError(403, 'No client record is linked to this account');

  req.db = db;
  req.client = client;
  next();
};
