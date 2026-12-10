export const roles = ['simple-user', 'admin', 'super-admin'] as const;
export type AccountRole = typeof roles[number];
export const roleLabels: Record<AccountRole, string> = { 'simple-user': 'Utilisateur', admin: 'Administrateur', 'super-admin': 'Super-administrateur' };
export const canAccessAdmin = (role: AccountRole | null) => role === 'admin' || role === 'super-admin';
export const canManageUsers = (role: AccountRole | null) => role === 'super-admin';
