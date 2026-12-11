import env from '../config/env.js';
import { ROLES } from '../config/roles.js';
import * as accountModel from '../models/account.model.js';
import * as profileModel from '../models/profile.model.js';
import { AppError, sendSuccess } from '../utils/http.js';

const findStaffOr404 = async (id) => {
  const staff = await profileModel.findByIdAndRole(id, ROLES.STAFF);
  if (!staff) throw new AppError(404, 'Staff member not found');
  return staff;
};

// Creates the login account (invite email: the staff member sets their own
// password) and the staff profile. Removes the account again if the profile fails.
export const create = async (req, res) => {
  const { full_name, email, phone } = req.body;

  const user = await accountModel.invite(email, `${env.studioUrl}/set-password`);
  let staff;
  try {
    staff = await profileModel.create({ id: user.id, role: ROLES.STAFF, full_name, email, phone });
  } catch (err) {
    await accountModel.remove(user.id).catch((cleanupErr) =>
      console.error(`Failed to remove auth user ${user.id} after staff creation failed:`, cleanupErr),
    );
    throw err;
  }

  sendSuccess(res, staff, 201);
};

export const list = async (req, res) => {
  sendSuccess(res, await profileModel.findAllByRole(ROLES.STAFF));
};

export const getById = async (req, res) => {
  sendSuccess(res, await findStaffOr404(req.params.id));
};

export const update = async (req, res) => {
  const staff = await findStaffOr404(req.params.id);

  // The login email lives in Supabase Auth; change it there first.
  if (req.body.email && req.body.email !== staff.email) {
    await accountModel.updateEmail(staff.id, req.body.email);
  }

  sendSuccess(res, await profileModel.update(staff.id, req.body));
};

// Deactivation blocks the API at once (profile flag) and blocks sign-in and
// token refresh (Supabase ban). The restricting step always runs first.
export const setStatus = async (req, res) => {
  const staff = await findStaffOr404(req.params.id);
  const { is_active } = req.body;

  let updated;
  if (is_active) {
    await accountModel.setBanned(staff.id, false);
    updated = await profileModel.update(staff.id, { is_active: true });
  } else {
    updated = await profileModel.update(staff.id, { is_active: false });
    await accountModel.setBanned(staff.id, true);
  }

  sendSuccess(res, updated);
};

// Deleting the login account cascades to the profile. Clients and projects the
// staff member created are kept (created_by becomes null).
export const remove = async (req, res) => {
  const staff = await findStaffOr404(req.params.id);
  await accountModel.remove(staff.id);
  sendSuccess(res, { id: staff.id });
};
