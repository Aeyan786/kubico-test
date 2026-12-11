export const ROLES = Object.freeze({
  ADMIN: 'admin',
  STAFF: 'staff',
  CLIENT: 'client',
});

// Roles that may manage clients and projects in Kubico Studio.
// Staff management itself is admin-only (see staff.routes.js).
export const STUDIO_ROLES = [ROLES.ADMIN, ROLES.STAFF];
