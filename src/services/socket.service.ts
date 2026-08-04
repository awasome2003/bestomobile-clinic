import { io, Socket } from 'socket.io-client';
import { Config } from '../constants/config';
import { useAuthStore } from '../store/auth.store';

let socket: Socket | null = null;

/** Connect to the WebSocket server (call once after authentication) */
export function connectSocket(): Socket | null {
  if (socket?.connected) return socket;

  const { accessToken, tenantSlug } = useAuthStore.getState();
  if (!accessToken || !tenantSlug) return null;

  socket = io(Config.WS_URL, {
    transports: ['websocket'],
    auth: { token: accessToken, tenantSlug },
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 3000,
  });

  socket.on('connect', () => {
    // eslint-disable-next-line no-console
    console.log('[WS] Connected:', socket?.id);
  });

  socket.on('disconnect', (reason) => {
    // eslint-disable-next-line no-console
    console.log('[WS] Disconnected:', reason);
  });

  socket.on('connect_error', (err) => {
    // eslint-disable-next-line no-console
    console.log('[WS] Connection error:', err.message);
  });

  return socket;
}

/** Disconnect and clean up the socket */
export function disconnectSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

/** Get the current socket instance (may be null) */
export function getSocket(): Socket | null {
  return socket;
}
