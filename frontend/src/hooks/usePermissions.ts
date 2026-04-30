import { useAuth } from './useAuth';
import { ROLE_PERMISSIONS } from '../lib/constants';

export function usePermissions() {
  const { user } = useAuth();

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    const perms = ROLE_PERMISSIONS[user.role] || [];
    if (perms.includes('*')) return true;
    return perms.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some((p) => hasPermission(p));
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    return permissions.every((p) => hasPermission(p));
  };

  const can = hasPermission;

  return { hasPermission, hasAnyPermission, hasAllPermissions, can };
}
