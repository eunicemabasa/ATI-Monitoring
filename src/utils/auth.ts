import { AuthUser } from '../types';

export const SUPER_ADMIN_EMAILS: readonly string[] = [
  'eunice.mabasa@neu.edu.ph',
  'c.nino.ati.da@gmail.com',
  'h.ambrosio.ati.da@gmail.com',
];

/**
 * Checks whether an email address belongs to an authorized Super Admin.
 * Strictly restricted to eunice.mabasa@neu.edu.ph, c.nino.ati.da@gmail.com, and h.ambrosio.ati.da@gmail.com.
 */
export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return SUPER_ADMIN_EMAILS.some((adminEmail) => adminEmail.toLowerCase() === normalized);
}

export interface UserRoleInfo {
  isSuperAdmin: boolean;
  roleTitle: string;
  roleBadge: string;
  category: 'super_admin' | 'viewer';
  description: string;
}

/**
 * Resolves role, badges, and permissions based on user email.
 */
export function getUserRoleInfo(email?: string | null): UserRoleInfo {
  if (isSuperAdminEmail(email)) {
    return {
      isSuperAdmin: true,
      roleTitle: 'Super Admin (HR Only)',
      roleBadge: 'Super Admin',
      category: 'super_admin',
      description:
        'Full HR Super Admin privileges to create, edit, delete, import, and manage all L&D training records and personnel.',
    };
  }

  return {
    isSuperAdmin: false,
    roleTitle: 'User (Viewing Only)',
    roleBadge: 'Viewing Only',
    category: 'viewer',
    description:
      'DA-ATI member account with read-only access to training records, commodity programs, and institutional metrics.',
  };
}

/**
 * Formats a user profile ensuring proper role assignment
 */
export function formatAuthUser(user: {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  department?: string;
  phone?: string;
}): AuthUser {
  const roleInfo = getUserRoleInfo(user.email);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    role: roleInfo.roleTitle,
    isSuperAdmin: roleInfo.isSuperAdmin,
    department: user.department || 'Information Services Division',
    phone: user.phone || '',
    authProvider: 'google',
    signedInAt: new Date().toISOString(),
  };
}
