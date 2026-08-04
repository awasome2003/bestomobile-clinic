import { useEffect } from 'react';
import { useUIStore } from '../store/ui.store';

// Simplified version — full implementation would use @react-native-community/netinfo
export function useNetworkStatus() {
  const isOnline = useUIStore((s) => s.isOnline);
  const setOnline = useUIStore((s) => s.setOnline);

  useEffect(() => {
    // NetInfo.addEventListener would go here
    // For now, assume online
    setOnline(true);
  }, [setOnline]);

  return isOnline;
}
