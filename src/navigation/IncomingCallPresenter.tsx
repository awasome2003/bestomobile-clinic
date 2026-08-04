/**
 * IncomingCallPresenter
 * ─────────────────────────────────────────────────────────────────
 * Mounted once at the root of the authenticated tree. Subscribes to
 * the global `useIncomingCallStore` and auto-presents the full-screen
 * IncomingCall modal whenever the store transitions to `ringing`.
 *
 * This decouples the socket layer from the navigator: `socket.ts`
 * pushes the payload into the store, and this component reacts.
 *
 * Notes:
 *   - Renders nothing — pure side-effect.
 *   - Dedupes by sessionId so we never present the same call twice
 *     even if the socket re-emits.
 *   - The IncomingCallScreen itself is responsible for resetting the
 *     store via `accept` / `decline` / `dismiss` once the user acts.
 */
import { useEffect, useRef } from 'react';
import { useIncomingCallStore } from '../store/incomingCall.store';
import { navigateToIncomingCall } from './navigationRef';

export function IncomingCallPresenter() {
  // Subscribe only to the bits we need so unrelated state changes
  // don't re-run our effect.
  const ringState = useIncomingCallStore((s) => s.state);
  const call = useIncomingCallStore((s) => s.call);

  // Track which sessionId we've already presented so a duplicate
  // socket emission doesn't re-trigger navigation.
  const lastPresentedRef = useRef<string | null>(null);

  useEffect(() => {
    if (ringState !== 'ringing' || !call?.sessionId) {
      // Idle / accepting / declining — clear the dedup guard so the
      // *next* fresh ringing call can be presented.
      if (ringState === 'idle') {
        lastPresentedRef.current = null;
      }
      return;
    }

    if (lastPresentedRef.current === call.sessionId) return;
    lastPresentedRef.current = call.sessionId;

    navigateToIncomingCall({
      sessionId: call.sessionId,
      callerName: call.callerName,
      callerRole: call.callerRole,
      callerAvatar: call.callerAvatar,
      type: call.type,
      reason: call.reason,
    });
  }, [ringState, call?.sessionId, call?.callerName, call?.callerRole, call?.callerAvatar, call?.type, call?.reason]);

  return null;
}
