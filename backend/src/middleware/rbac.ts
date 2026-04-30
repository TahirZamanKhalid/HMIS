import { Request, Response, NextFunction } from 'express';
import { sendForbidden } from '../utils/response';

type RoleName =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'DOCTOR'
  | 'NURSE'
  | 'PHARMACIST'
  | 'LAB_TECHNICIAN'
  | 'RECEPTIONIST'
  | 'ACCOUNTANT'
  | 'INSURANCE_OFFICER';

type Action = 'CREATE' | 'READ' | 'UPDATE' | 'DELETE';

interface Permission {
  resource: string;
  actions: Action[];
}

// Define permissions per role
const rolePermissions: Record<RoleName, Permission[]> = {
  SUPER_ADMIN: [
    { resource: '*', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
  ],
  ADMIN: [
    { resource: 'facilities', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'users', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'departments', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'wards', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'beds', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'reports', actions: ['READ'] },
    { resource: 'patients', actions: ['READ'] },
    { resource: 'roles', actions: ['READ'] },
    { resource: 'billing', actions: ['READ'] },
    { resource: 'insurance', actions: ['READ'] },
  ],
  DOCTOR: [
    { resource: 'patients', actions: ['CREATE', 'READ', 'UPDATE'] },
    { resource: 'appointments', actions: ['CREATE', 'READ', 'UPDATE'] },
    { resource: 'consultations', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'vitals', actions: ['CREATE', 'READ'] },
    { resource: 'diagnoses', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'prescriptions', actions: ['CREATE', 'READ', 'UPDATE'] },
    { resource: 'lab-orders', actions: ['CREATE', 'READ'] },
    { resource: 'admissions', actions: ['CREATE', 'READ', 'UPDATE'] },
    { resource: 'discharge', actions: ['CREATE'] },
    { resource: 'nursing-notes', actions: ['READ'] },
    { resource: 'reports', actions: ['READ'] },
  ],
  NURSE: [
    { resource: 'patients', actions: ['READ'] },
    { resource: 'vitals', actions: ['CREATE', 'READ', 'UPDATE'] },
    { resource: 'nursing-notes', actions: ['CREATE', 'READ', 'UPDATE'] },
    { resource: 'admissions', actions: ['READ', 'UPDATE'] },
    { resource: 'appointments', actions: ['READ'] },
    { resource: 'consultations', actions: ['READ'] },
  ],
  PHARMACIST: [
    { resource: 'pharmacy', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'drugs', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'inventory', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'dispensing', actions: ['CREATE', 'READ'] },
    { resource: 'prescriptions', actions: ['READ', 'UPDATE'] },
    { resource: 'patients', actions: ['READ'] },
  ],
  LAB_TECHNICIAN: [
    { resource: 'lab-orders', actions: ['CREATE', 'READ', 'UPDATE'] },
    { resource: 'lab-results', actions: ['CREATE', 'READ', 'UPDATE'] },
    { resource: 'lab-catalog', actions: ['CREATE', 'READ', 'UPDATE'] },
    { resource: 'patients', actions: ['READ'] },
  ],
  RECEPTIONIST: [
    { resource: 'patients', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'appointments', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'billing', actions: ['CREATE', 'READ'] },
    { resource: 'invoices', actions: ['CREATE', 'READ'] },
  ],
  ACCOUNTANT: [
    { resource: 'billing', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'invoices', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'payments', actions: ['CREATE', 'READ', 'UPDATE'] },
    { resource: 'insurance', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'reports', actions: ['READ'] },
  ],
  INSURANCE_OFFICER: [
    { resource: 'insurance', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE'] },
    { resource: 'billing', actions: ['READ'] },
    { resource: 'claims', actions: ['CREATE', 'READ', 'UPDATE'] },
    { resource: 'patients', actions: ['READ'] },
  ],
};

/**
 * Check if a role has permission to perform action on resource
 */
const hasPermission = (roleName: string, resource: string, action: Action): boolean => {
  const permissions = rolePermissions[roleName as RoleName];
  if (!permissions) return false;

  return permissions.some(
    (p) =>
      (p.resource === '*' || p.resource === resource) &&
      p.actions.includes(action)
  );
};

/**
 * Require specific roles middleware
 */
export const requireRoles = (...roles: RoleName[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendForbidden(res, 'Authentication required');
      return;
    }

    if (!roles.includes(req.user.roleName as RoleName)) {
      sendForbidden(
        res,
        `Access denied. Required roles: ${roles.join(', ')}`
      );
      return;
    }

    next();
  };
};

/**
 * Require permission on a resource middleware
 */
export const requirePermission = (resource: string, action: Action) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendForbidden(res, 'Authentication required');
      return;
    }

    if (!hasPermission(req.user.roleName, resource, action)) {
      sendForbidden(
        res,
        `Insufficient permissions to ${action} ${resource}`
      );
      return;
    }

    next();
  };
};

/**
 * Allow only specific roles, or super admin
 */
export const allowRoles = (...roles: RoleName[]) => {
  const allAllowed: RoleName[] = ['SUPER_ADMIN', ...roles];
  return requireRoles(...allAllowed);
};

export { hasPermission, rolePermissions };
