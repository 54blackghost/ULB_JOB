export const roles = ['simple-user', 'admin', 'super-admin'];
export const roleLabels = { 'simple-user': 'Utilisateur', admin: 'Administrateur', 'super-admin': 'Super-administrateur' };
export const canAccessAdmin = (role) => role === 'admin' || role === 'super-admin';
export const canManageUsers = (role) => role === 'super-admin';
