export const roles = ['simple-user', 'admin', 'super-admin'] ;
/** @typedef {'simple-user' | 'admin' | 'super-admin'} AccountRole */

/** @type {Record<AccountRole, string>} */
export const roleLabels = { 'simple-user': 'Utilisateur', 'admin': 'Administrateur', 'super-admin': 'Super-administrateur' };

/** @param {AccountRole | null} role */
export const canAccessAdmin = (role) => role === 'admin' || role === 'super-admin';

/** @param {AccountRole | null} role */
export const canManageUsers = (role) => role === 'super-admin';
