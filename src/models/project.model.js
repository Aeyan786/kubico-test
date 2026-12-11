import { supabaseAdmin } from '../config/supabase.js';

const BASE_COLUMNS = 'id, name, location, start_date, end_date, status, created_at, updated_at';
const COLUMNS = `${BASE_COLUMNS}, client:clients (id, full_name, email, phone)`;

const table = () => supabaseAdmin.from('projects');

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

export const create = async (fields) => {
  const { data, error } = await table().insert(fields).select(COLUMNS).single();
  if (error) throw error;
  return data;
};

export const update = async (id, fields) => {
  const { data, error } = await table().update(fields).eq('id', id).select(COLUMNS).single();
  if (error) throw error;
  return data;
};

export const remove = async (id) => {
  const { error } = await table().delete().eq('id', id);
  if (error) throw error;
};

// --- My Kubico: run with the client's own token, so RLS applies. The
// client_id filter repeats the RLS rule as a second line of defence. ---

export const findAllForClient = async (db, clientId) => {
  const { data, error } = await db
    .from('projects')
    .select(BASE_COLUMNS)
    .eq('client_id', clientId)
    .order('start_date', { ascending: false });
  if (error) throw error;
  return data;
};

export const findByIdForClient = async (db, clientId, id) => {
  const { data, error } = await db
    .from('projects')
    .select(BASE_COLUMNS)
    .eq('id', id)
    .eq('client_id', clientId)
    .maybeSingle();
  if (error) throw error;
  return data;
};
