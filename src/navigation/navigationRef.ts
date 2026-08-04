import { createNavigationContainerRef, StackActions } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

/**
 * Push a screen onto the current stack if navigation is mounted.
 * Safe no-op otherwise (e.g. cold-start before container ready).
 */
export function safePush(name: string, params?: Record<string, unknown>): void {
  if (!navigationRef.isReady()) return;
  try {
    navigationRef.dispatch(StackActions.push(name, params));
  } catch {
    // Fall back to navigate when push is unsupported (tab navigators)
    try { (navigationRef as any).navigate(name, params); } catch {}
  }
}

/**
 * Navigate to a nested screen via top-level navigator (works from any stack).
 */
export function safeNavigate(name: string, params?: Record<string, unknown>): void {
  if (!navigationRef.isReady()) return;
  try { (navigationRef as any).navigate(name, params); } catch {}
}

/**
 * Present the full-screen IncomingCallScreen modal.
 * Used from the FCM background handler when an `incoming_call` push arrives
 * and from the in-app socket listener when `video:incoming-call` fires.
 */
export function navigateToIncomingCall(params: {
  sessionId: string;
  callerName?: string;
  callerRole?: string;
  callerAvatar?: string;
  reason?: string;
  type?: string;
}): void {
  safeNavigate('Modal', { screen: 'IncomingCall', params });
}

/**
 * Open the standalone session chat thread (post-call or emergency-chat).
 */
export function navigateToSessionChat(params: { sessionId: string; title?: string }): void {
  safeNavigate('Modal', { screen: 'SessionChat', params });
}

/**
 * Open the live video call (used by Accept actions on incoming-call screen + chat threads).
 */
export function navigateToVideoCall(params: { sessionId?: string; appointmentId?: string }): void {
  safeNavigate('Modal', { screen: 'VideoCall', params });
}
