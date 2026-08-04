export const ROLES = {
  // Patient-side
  PATIENT: 'patient',
  GUARDIAN: 'guardian',
  // Staff-side (all route to staff/doctor navigator)
  DOCTOR: 'doctor',
  PRODUCT_OWNER: 'product_owner',
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MANAGER: 'manager',
  DEPARTMENT_MANAGER: 'department_manager',
  RECEPTIONIST: 'receptionist',
  SUPPORT_STAFF: 'support_staff',
  BILLING_OFFICER: 'billing_officer',
  ACCOUNTANT: 'accountant',
  HR_PAYROLL_MANAGER: 'hr_payroll_manager',
  IT_SUPPORT: 'it_support',
} as const;

export type MobileRole = (typeof ROLES)[keyof typeof ROLES];

export const PATIENT_ROLES: readonly string[] = [ROLES.PATIENT, ROLES.GUARDIAN] as const;

const STAFF_ROLES: readonly string[] = [
  ROLES.DOCTOR,
  ROLES.PRODUCT_OWNER,
  ROLES.SUPER_ADMIN,
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.DEPARTMENT_MANAGER,
  ROLES.RECEPTIONIST,
  ROLES.SUPPORT_STAFF,
  ROLES.BILLING_OFFICER,
  ROLES.ACCOUNTANT,
  ROLES.HR_PAYROLL_MANAGER,
  ROLES.IT_SUPPORT,
] as const;

export function isPatientRole(role: string): boolean {
  return role === ROLES.PATIENT || role === ROLES.GUARDIAN;
}

/** Returns true for doctor and all other staff/admin roles */
export function isStaffRole(role: string): boolean {
  return STAFF_ROLES.includes(role);
}

/** @deprecated Use isStaffRole — kept for backward compatibility */
export function isDoctorRole(role: string): boolean {
  return isStaffRole(role);
}

/** Roles that should see the Inventory tab (have INVENTORY_READ+ permissions) */
const INVENTORY_ROLES: readonly string[] = [
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.RECEPTIONIST,
] as const;

export function hasInventoryAccess(role: string): boolean {
  return INVENTORY_ROLES.includes(role);
}
