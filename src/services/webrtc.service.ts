/**
 * WebRTC Service — encapsulates all peer connection logic.
 *
 * Singleton module that manages:
 * - Local media streams (camera + mic)
 * - RTCPeerConnection lifecycle
 * - SDP offer/answer creation
 * - ICE candidate buffering & relay
 * - Media track toggling
 *
 * Communicates via socket.ts for signaling.
 */
import {
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  mediaDevices,
  MediaStream,
} from 'react-native-webrtc';
import {
  joinVideoRoom,
  leaveVideoRoom,
  sendVideoOffer,
  sendVideoAnswer,
  sendIceCandidate,
  sendMediaToggle,
} from '../api/socket';
import type { IceServer } from '../types/models';

// ── Module-level state ──
let peerConnection: RTCPeerConnection | null = null;
let localStream: MediaStream | null = null;
let pendingIceCandidates: RTCIceCandidate[] = [];
let currentRoomId: string | null = null;
let iceServers: IceServer[] = [];

// ── ICE Server Configuration ──

export function setIceServers(servers: IceServer[]): void {
  iceServers = servers;
}

// ── Local Media ──

export async function startLocalStream(
  facingMode: 'user' | 'environment' = 'user',
): Promise<MediaStream> {
  const stream = (await mediaDevices.getUserMedia({
    audio: true,
    video: {
      facingMode,
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 24 },
    },
  })) as MediaStream;

  localStream = stream;
  return stream;
}

export function getLocalStream(): MediaStream | null {
  return localStream;
}

// ── Peer Connection ──

export function createPeerConnection(
  roomId: string,
  onRemoteStream: (stream: MediaStream) => void,
  onConnectionStateChange: (state: string) => void,
): RTCPeerConnection {
  const pc = new RTCPeerConnection({ iceServers });

  // Add local tracks to the connection
  if (localStream) {
    localStream.getTracks().forEach((track) => {
      pc.addTrack(track, localStream!);
    });
  }

  // Handle remote tracks
  pc.addEventListener('track', (event: any) => {
    if (event.streams && event.streams[0]) {
      onRemoteStream(event.streams[0] as MediaStream);
    }
  });

  // Trickle ICE — relay candidates to remote peer
  pc.addEventListener('icecandidate', (event: any) => {
    if (event.candidate && currentRoomId) {
      sendIceCandidate(currentRoomId, event.candidate);
    }
  });

  // Connection state monitoring
  pc.addEventListener('connectionstatechange', () => {
    onConnectionStateChange(pc.connectionState);
  });

  pc.addEventListener('iceconnectionstatechange', () => {
    if (__DEV__) {
      console.log('[WebRTC] ICE state:', pc.iceConnectionState);
    }
  });

  peerConnection = pc;
  currentRoomId = roomId;
  return pc;
}

// ── SDP Negotiation ──

export async function createOffer(): Promise<void> {
  if (!peerConnection || !currentRoomId) return;

  const offer = await peerConnection.createOffer({
    offerToReceiveAudio: true,
    offerToReceiveVideo: true,
  });
  await peerConnection.setLocalDescription(offer);
  sendVideoOffer(currentRoomId, offer);
}

export async function handleOffer(sdp: any): Promise<void> {
  if (!peerConnection || !currentRoomId) return;

  await peerConnection.setRemoteDescription(new RTCSessionDescription(sdp));

  // Flush buffered ICE candidates
  await _flushPendingCandidates();

  // Create and send answer
  const answer = await peerConnection.createAnswer();
  await peerConnection.setLocalDescription(answer);
  sendVideoAnswer(currentRoomId, answer);
}

export async function handleAnswer(sdp: any): Promise<void> {
  if (!peerConnection) return;

  await peerConnection.setRemoteDescription(new RTCSessionDescription(sdp));

  // Flush buffered ICE candidates
  await _flushPendingCandidates();
}

export async function handleRemoteIceCandidate(candidate: any): Promise<void> {
  if (!peerConnection) return;

  const iceCandidate = new RTCIceCandidate(candidate);

  // Buffer if remote description not yet set
  if (!peerConnection.remoteDescription) {
    pendingIceCandidates.push(iceCandidate);
    return;
  }

  await peerConnection.addIceCandidate(iceCandidate);
}

async function _flushPendingCandidates(): Promise<void> {
  if (!peerConnection || pendingIceCandidates.length === 0) return;

  const candidates = [...pendingIceCandidates];
  pendingIceCandidates = [];

  for (const candidate of candidates) {
    try {
      await peerConnection.addIceCandidate(candidate);
    } catch (err) {
      if (__DEV__) console.warn('[WebRTC] Failed to add buffered ICE candidate:', err);
    }
  }
}

// ── Media Controls ──

export function toggleAudio(enabled: boolean): void {
  if (!localStream) return;
  localStream.getAudioTracks().forEach((track) => {
    track.enabled = enabled;
  });
  if (currentRoomId) {
    sendMediaToggle(currentRoomId, 'audio', enabled);
  }
}

export async function toggleVideo(enabled: boolean): Promise<void> {
  if (!localStream) return;

  const videoTrack = localStream.getVideoTracks()[0];

  if (enabled) {
    // Check if the existing track is still alive. On some devices, disabling the track
    // causes the OS to release the camera hardware. When that happens, the track's
    // readyState becomes 'ended' and re-enabling it produces a permanent black frame.
    if (!videoTrack || videoTrack.readyState === 'ended') {
      // Acquire a fresh camera stream and replace the dead track
      try {
        const newStream = (await mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 24 },
          },
        })) as MediaStream;

        const newTrack = newStream.getVideoTracks()[0];
        if (!newTrack) return;

        // Replace in localStream so RTCView renders the new track
        if (videoTrack) localStream.removeTrack(videoTrack);
        localStream.addTrack(newTrack);

        // Replace in the peer connection so the remote side gets the new track
        if (peerConnection) {
          const senders = peerConnection.getSenders ? peerConnection.getSenders() : [];
          const videoSender = senders.find(
            (s: any) => s.track?.kind === 'video' || (s.track === null && s._trackKind === 'video'),
          );
          if (videoSender && typeof videoSender.replaceTrack === 'function') {
            await videoSender.replaceTrack(newTrack);
          } else {
            // Fallback: remove old sender and add new track
            try {
              if (videoSender) (peerConnection as any).removeTrack(videoSender);
            } catch {}
            peerConnection.addTrack(newTrack, localStream);
          }
        }
      } catch (err) {
        if (__DEV__) console.warn('[WebRTC] Failed to re-acquire camera after black screen:', err);
      }
    } else {
      // Track is still alive — just re-enable it
      videoTrack.enabled = true;
    }
  } else {
    // Disabling: simply set enabled=false (keeps track alive for quick re-enable)
    if (videoTrack) videoTrack.enabled = false;
  }

  if (currentRoomId) {
    sendMediaToggle(currentRoomId, 'video', enabled);
  }
}

export function switchCamera(): void {
  if (!localStream) return;
  const videoTrack = localStream.getVideoTracks()[0];
  if (videoTrack && typeof (videoTrack as any)._switchCamera === 'function') {
    (videoTrack as any)._switchCamera();
  }
}

/**
 * Toggle speaker/earpiece output.
 * Uses react-native-webrtc's internal audio output selection when available,
 * falls back to InCallManager if installed.
 */
export function setSpeakerEnabled(enabled: boolean): void {
  try {
    // react-native-webrtc exposes a private helper on some builds
    const webrtcModule = require('react-native-webrtc');
    if (webrtcModule.AudioOutputRoute) {
      webrtcModule.AudioOutputRoute.setAudioOutput(enabled ? 'speaker' : 'earpiece');
    } else if (webrtcModule.MediaStreamTrack?.prototype?._setSpeakerphoneOn) {
      // Older builds expose it on the track prototype
      (webrtcModule.MediaStreamTrack.prototype as any)._setSpeakerphoneOn(enabled);
    }
  } catch {
    // If no native audio routing API is available, this is a no-op.
    // Install react-native-incall-manager for full speaker control.
    if (__DEV__) {
      console.warn('[WebRTC] Speaker toggle: no native audio routing module available');
    }
  }
}

// ── Signaling Room ──

export function joinRoom(roomId: string, token: string, iv: string): void {
  currentRoomId = roomId;
  joinVideoRoom(roomId, token, iv);
}

// ── Cleanup ──

export function cleanup(): void {
  // Leave signaling room
  if (currentRoomId) {
    leaveVideoRoom(currentRoomId);
  }

  // Stop local media
  if (localStream) {
    localStream.getTracks().forEach((track) => track.stop());
    localStream = null;
  }

  // Close peer connection
  if (peerConnection) {
    peerConnection.close();
    peerConnection = null;
  }

  // Reset state
  pendingIceCandidates = [];
  currentRoomId = null;
}

export function getPeerConnection(): RTCPeerConnection | null {
  return peerConnection;
}
