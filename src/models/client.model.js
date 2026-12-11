import env from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { ROLES } from '../config/roles.js';
import * as accountModel from './account.model.js';
import * as profileModel from './profile.model.js';

const COLUMNS = 'id, user_id, full_name, email, phone, created_at, updated_at';
const PROJECT_COLUMNS = 'id, name, location, start_date, end_date, status, created_at, updated_at';

const table = () => supabaseAdmin.from('clients');

export const findAll = async () => {
  const { data, error } = await table().select(COLUMNS).order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const findById = async (id) => {
  const { data, error } = await table().select(COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
};

export const findByIdWithProjects = async (id) => {
  const { data, error } = await table()
    .select(`${COLUMNS}, projects (${PROJECT_COLUMNS})`)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
};

// Emails are stored lower-case (see validators), so an exact match is enough.
export const findByEmail = async (email) => {
  const { data, error } = await table().select(COLUMNS).eq('email', email).maybeSingle();
  if (error) throw error;
  return data;
};

export const findByUserId = async (userId) => {
  const { data, error } = await table().select(COLUMNS).eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data;
};

export const update = async (id, fields) => {
  const { data, error } = await table().update(fields).eq('id', id).select(COLUMNS).single();
  if (error) throw error;
  return data;
};

export const countProjects = async (id) => {
  const { count, error } = await supabaseAdmin
    .from('projects')
    .select('id', { count: 'exact', head: true })
    .eq('client_id', id);
  if (error) throw error;
  return count;
};

// Creates the client's My Kubico login (invite email), its profile and the
// client record. If any step fails, the login account is removed again.
export const createWithAccount = async ({ full_name, email, phone }, createdBy) => {
  const user = await accountModel.invite(email, `${env.portalUrl}/set-password`);
  try {
    await profileModel.create({ id: user.id, role: ROLES.CLIENT });
    const { data, error } = await table()
      .insert({ user_id: user.id, full_name, email, phone, created_by: createdBy })
      .select(COLUMNS)
      .single();
    if (error) throw error;
    return data;
  } catch (err) {
    await accountModel.remove(user.id).catch((cleanupErr) =>
      console.error(`Failed to remove auth user ${user.id} after client creation failed:`, cleanupErr),
    );
    throw err;
  }
};

// Deletes the client record, then its login account (which removes the profile).
// The database refuses the delete while the client still has projects.
export const removeWithAccount = async (client) => {
  const { error } = await table().delete().eq('id', client.id);
  if (error) throw error;
  if (client.user_id) await accountModel.remove(client.user_id);
};

// --- My Kubico: run with the client's own token, so RLS applies. ---

export const findOwn = async (db, userId) => {
  const { data, error } = await db
    .from('clients')
    .select('id, full_name, email, phone, created_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
};
