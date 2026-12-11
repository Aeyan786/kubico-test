import { supabaseAdmin } from '../config/supabase.js';

const COLUMNS = 'id, role, full_name, email, phone, is_active, created_at, updated_at';

const table = () => supabaseAdmin.from('profiles');

export const findById = async (id) => {
  const { data, error } = await table().select(COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
};

export const findByIdAndRole = async (id, role) => {
  const { data, error } = await table()
    .select(COLUMNS)
    .eq('id', id)
    .eq('role', role)
    .maybeSingle();
  if (error) throw error;
  return data;
};

export const findAllByRole = async (role) => {
  const { data, error } = await table()
    .select(COLUMNS)
    .eq('role', role)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const create = async (profile) => {
  const { data, error } = await table().insert(profile).select(COLUMNS).single();
  if (error) throw error;
  return data;
};

export const update = async (id, fields) => {
  const { data, error } = await table().update(fields).eq('id', id).select(COLUMNS).single();
  if (error) throw error;
  return data;
};
