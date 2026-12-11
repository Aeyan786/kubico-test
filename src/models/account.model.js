// Supabase Auth accounts (login credentials). All calls use the service role.
import { supabaseAdmin } from '../config/supabase.js';

const BAN_FOREVER = '876000h'; // ~100 years

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

// Creates the account and emails an invite link; the user sets their own password.
export const invite = async (email, redirectTo) => {
  const data = unwrap(await supabaseAdmin.auth.admin.inviteUserByEmail(email, { redirectTo }));
  return data.user;
};

// Verifies an access token with Supabase Auth and returns its user.
export const getUserByToken = async (accessToken) => {
  const { data, error } = await supabaseAdmin.auth.getUser(accessToken);
  if (error || !data.user) return null;
  return data.user;
};

export const updateEmail = async (id, email) =>
  unwrap(await supabaseAdmin.auth.admin.updateUserById(id, { email, email_confirm: true }));

export const updatePassword = async (id, password) =>
  unwrap(await supabaseAdmin.auth.admin.updateUserById(id, { password }));

// A banned user can't sign in or refresh their session.
export const setBanned = async (id, banned) =>
  unwrap(
    await supabaseAdmin.auth.admin.updateUserById(id, {
      ban_duration: banned ? BAN_FOREVER : 'none',
    }),
  );

// Deleting the account cascades to its profiles row.
export const remove = async (id) => unwrap(await supabaseAdmin.auth.admin.deleteUser(id));

// Ends the session the access token belongs to.
export const signOut = async (accessToken) =>
  unwrap(await supabaseAdmin.auth.admin.signOut(accessToken, 'local'));
