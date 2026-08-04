import { useRef, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Polls `fetchFn` at `intervalMs` while the screen is focused.
 * Auto-pauses when navigating away, resumes + immediate fetch on focus.
 */
export function useLivePolling(fetchFn: () => Promise<void>, intervalMs = 15000) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchFn();
      intervalRef.current = setInterval(fetchFn, intervalMs);
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }, [fetchFn, intervalMs]),
  );
}
