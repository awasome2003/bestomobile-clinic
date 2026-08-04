import React from 'react';
import { useAuthStore } from '../store/auth.store';

interface PermissionGateProps {
  /** Single permission check */
  required?: string;
  /** Pass if user has ANY of these permissions */
  any?: string[];
  /** Pass if user has ALL of these permissions */
  all?: string[];
  /** Rendered when permission check fails */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Renders children only when the current user has the required permission(s).
 *
 * Usage:
 *   <PermissionGate required="appointment:create">
 *     <Button title="New Appointment" />
 *   </PermissionGate>
 */
export function PermissionGate({ required, any, all, fallback = null, children }: PermissionGateProps) {
  const permissions = useAuthStore((s) => s.permissions);

  if (required && !permissions.includes(required)) return <>{fallback}</>;
  if (any && !any.some((p) => permissions.includes(p))) return <>{fallback}</>;
  if (all && !all.every((p) => permissions.includes(p))) return <>{fallback}</>;

  return <>{children}</>;
}
