import { useState, useEffect } from 'react';
import { tenantApi, Tenant } from '../api/tenant.api';
import { useAuthStore } from '../store/auth.store';

// Module-level cache: survives re-renders, clears on app restart
const clinicCache: Record<string, Tenant> = {};

export function useClinicInfo() {
  const tenantSlug = useAuthStore((s) => s.tenantSlug);
  const [clinic, setClinic] = useState<Tenant | null>(
    tenantSlug ? clinicCache[tenantSlug] || null : null,
  );
  const [loading, setLoading] = useState(!clinic);

  useEffect(() => {
    if (!tenantSlug) return;
    if (clinicCache[tenantSlug]) {
      setClinic(clinicCache[tenantSlug]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    tenantApi
      .getTenantBySlug(tenantSlug)
      .then((res) => {
        if (!cancelled) {
          clinicCache[tenantSlug] = res.data;
          setClinic(res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [tenantSlug]);

  return { clinic, loading };
}
