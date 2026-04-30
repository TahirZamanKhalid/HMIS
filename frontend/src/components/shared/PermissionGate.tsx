import React from 'react';
import { usePermissions } from '../../hooks/usePermissions';

interface PermissionGateProps {
  permission: string | string[];
  requireAll?: boolean;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export const PermissionGate: React.FC<PermissionGateProps> = ({
  permission,
  requireAll = false,
  fallback = null,
  children,
}) => {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermissions();

  let allowed: boolean;
  if (Array.isArray(permission)) {
    allowed = requireAll ? hasAllPermissions(permission) : hasAnyPermission(permission);
  } else {
    allowed = hasPermission(permission);
  }

  return <>{allowed ? children : fallback}</>;
};
