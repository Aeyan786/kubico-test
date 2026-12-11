import env from '../config/env.js';
import { createAuthClient } from '../config/supabase.js';
import { ROLES, STUDIO_ROLES } from '../config/roles.js';
import * as accountModel from '../models/account.model.js';
import * as profileModel from '../models/profile.model.js';
import * as clientModel from '../models/client.model.js';
import { AppError, sendSuccess } from '../utils/http.js';

const PORTALS = {
  studio: { roles: STUDIO_ROLES, url: env.studioUrl },
  'my-kubico': { roles: [ROLES.CLIENT], url: env.portalUrl },
};

const formatSession = (session) => ({
  access_token: session.access_token, 
  refresh_token: session.refresh_token,
  token_type: session.token_type,
  expires_in: session.expires_in,
  expires_at: session.expires_at,
});

// Same shape for every role; a client's details come from their client record.
const toUser = async (profile) => {
  if (profile.role !== ROLES.CLIENT) {
    const { id, role, full_name, email, phone } = profile;
    return { id, role, full_name, email, phone };
  }
  const client = await clientModel.findByUserId(profile.id);
  return {
    id: profile.id,
    role: profile.role,
    full_name: client?.full_name ?? null,
    email: client?.email ?? null,
    phone: client?.phone ?? null,
    client_id: client?.id ?? null,
  };
};

// Sessions opened from an invite or password-recovery email link carry an
// "amr" claim without "password". Requiring that means a token from a normal
// sign-in can't be used to set a new password without the current one.
const isEmailLinkSession = (accessToken) => {
  try {
    const payload = JSON.parse(Buffer.from(accessToken.split('.')[1], 'base64url').toString('utf8'));
    const methods = (payload.amr || []).map((entry) => (typeof entry === 'string' ? entry : entry.method));
    return methods.length > 0 && !methods.includes('password');
  } catch {
    return false;
  }
};

export const login = async (req, res) => {
  const { email, password, portal } = req.body;

  const { data, error } = await createAuthClient().auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === 'user_banned') throw new AppError(403, 'This account has been deactivated');
    if (error.status === 429) throw new AppError(429, 'Too many sign-in attempts. Please try again later');
    throw new AppError(401, 'Invalid email or password');
  }

  const profile = await profileModel.findById(data.user.id);
  const allowed = profile && profile.is_active && PORTALS[portal].roles.includes(profile.role);
  if (!allowed) {
    await accountModel.signOut(data.session.access_token).catch(() => {});
    if (profile && !profile.is_active) throw new AppError(403, 'This account has been deactivated');
    throw new AppError(403, 'This account cannot sign in to this portal');
  }

  sendSuccess(res, { session: formatSession(data.session), user: await toUser(profile) });
};

export const refresh = async (req, res) => {
  const { data, error } = await createAuthClient().auth.refreshSession({
    refresh_token: req.body.refresh_token,
  });
  if (error || !data.session) throw new AppError(401, 'Session expired. Please sign in again');

  sendSuccess(res, { session: formatSession(data.session) });
};

export const logout = async (req, res) => {
  await accountModel.signOut(req.accessToken);
  sendSuccess(res, { message: 'Signed out' });
};

export const me = async (req, res) => {
  sendSuccess(res, await toUser(req.profile));
};

// Always answers the same way, so it can't be used to discover which emails exist.
export const forgotPassword = async (req, res) => {
  const { email, portal } = req.body;
  const { error } = await createAuthClient().auth.resetPasswordForEmail(email, {
    redirectTo: `${PORTALS[portal].url}/reset-password`,
  });
  if (error) console.warn('Password reset email was not sent:', error.code || error.message);

  sendSuccess(res, {
    message: 'If an account exists for this email, a password reset link has been sent.',
  });
};

// Completes both the invite flow (first password) and the forgot-password flow.
// access_token is the one Supabase puts in the email link's redirect URL.
export const resetPassword = async (req, res) => {
  const { access_token, password } = req.body;

  const user = await accountModel.getUserByToken(access_token);
  if (!user || !isEmailLinkSession(access_token)) {
    throw new AppError(401, 'This link is invalid or has expired. Please request a new one');
  }

  const profile = await profileModel.findById(user.id);
  if (!profile || !profile.is_active) {
    throw new AppError(403, 'This account cannot set a password');
  }

  await accountModel.updatePassword(user.id, password);
  // The email-link session has done its job; the user now signs in normally.
  await accountModel.signOut(access_token).catch(() => {});

  sendSuccess(res, { message: 'Password set. You can now sign in.' });
};

export const changePassword = async (req, res) => {
  const { current_password, new_password } = req.body;

  const { data, error } = await createAuthClient().auth.signInWithPassword({
    email: req.user.email,
    password: current_password,
  });
  if (error) throw new AppError(400, 'Current password is incorrect');
  // That sign-in only checked the password; end the session it created.
  await accountModel.signOut(data.session.access_token).catch(() => {});

  await accountModel.updatePassword(req.user.id, new_password);
  sendSuccess(res, { message: 'Password updated' });
};
