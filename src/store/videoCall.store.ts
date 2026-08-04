import { create } from 'zustand';
import type { MediaStream } from 'react-native-webrtc';

export type VideoCallState =
  | 'idle'
  | 'joining'
  | 'waiting'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'ended'
  | 'error';

interface VideoCallStore {
  // Connection state
  callState: VideoCallState;
  sessionId: string | null;
  roomId: string | null;
  token: string | null;
  iv: string | null;
  participantRole: 'doctor' | 'patient' | null;

  // Peer info
  remoteUserName: string | null;
  remoteUserRole: 'doctor' | 'patient' | null;

  // Media streams
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;

  // Media controls
  isMuted: boolean;
  isCameraOff: boolean;
  isSpeakerOn: boolean;
  isFrontCamera: boolean;

  // Call metadata
  callDuration: number;
  maxDuration: number;
  errorMessage: string | null;

  // Remote media state
  remoteAudioEnabled: boolean;
  remoteVideoEnabled: boolean;

  // Hold state
  isOnHold: boolean;

  // Actions
  setCallState: (state: VideoCallState) => void;
  setSessionInfo: (info: {
    sessionId: string;
    roomId: string;
    token: string;
    iv: string;
    participantRole: 'doctor' | 'patient';
    maxDuration: number;
  }) => void;
  setRemoteUser: (name: string, role: 'doctor' | 'patient') => void;
  setLocalStream: (stream: MediaStream | null) => void;
  setRemoteStream: (stream: MediaStream | null) => void;
  toggleMute: () => void;
  toggleCamera: () => void;
  toggleSpeaker: () => void;
  toggleCameraFacing: () => void;
  incrementDuration: () => void;
  setRemoteMedia: (mediaType: 'audio' | 'video', enabled: boolean) => void;
  setMaxDuration: (d: number) => void;
  toggleHold: () => void;
  setError: (msg: string) => void;
  reset: () => void;
}

export const useVideoCallStore = create<VideoCallStore>((set, get) => ({
  callState: 'idle',
  sessionId: null,
  roomId: null,
  token: null,
  iv: null,
  participantRole: null,

  remoteUserName: null,
  remoteUserRole: null,

  localStream: null,
  remoteStream: null,

  isMuted: false,
  isCameraOff: false,
  isSpeakerOn: true,
  isFrontCamera: true,

  callDuration: 0,
  maxDuration: 1800,
  errorMessage: null,

  remoteAudioEnabled: true,
  remoteVideoEnabled: true,

  isOnHold: false,

  setCallState: (callState) => set({ callState }),

  setSessionInfo: ({ sessionId, roomId, token, iv, participantRole, maxDuration }) =>
    set({ sessionId, roomId, token, iv, participantRole, maxDuration }),

  setRemoteUser: (name, role) => set({ remoteUserName: name, remoteUserRole: role }),

  setLocalStream: (stream) => set({ localStream: stream }),

  setRemoteStream: (stream) => set({ remoteStream: stream }),

  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),

  toggleCamera: () => set((s) => ({ isCameraOff: !s.isCameraOff })),

  toggleSpeaker: () => set((s) => ({ isSpeakerOn: !s.isSpeakerOn })),

  toggleCameraFacing: () => set((s) => ({ isFrontCamera: !s.isFrontCamera })),

  incrementDuration: () => set((s) => ({ callDuration: s.callDuration + 1 })),

  setRemoteMedia: (mediaType, enabled) =>
    set(mediaType === 'audio' ? { remoteAudioEnabled: enabled } : { remoteVideoEnabled: enabled }),

  setMaxDuration: (d) => set({ maxDuration: d }),

  toggleHold: () => set((s) => ({ isOnHold: !s.isOnHold })),

  setError: (msg) => set({ callState: 'error', errorMessage: msg }),

  reset: () => {
    const { localStream } = get();
    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
    }
    set({
      callState: 'idle',
      sessionId: null,
      roomId: null,
      token: null,
      iv: null,
      participantRole: null,
      remoteUserName: null,
      remoteUserRole: null,
      localStream: null,
      remoteStream: null,
      isMuted: false,
      isCameraOff: false,
      isSpeakerOn: true,
      isFrontCamera: true,
      callDuration: 0,
      maxDuration: 1800,
      errorMessage: null,
      remoteAudioEnabled: true,
      remoteVideoEnabled: true,
      isOnHold: false,
    });
  },
}));
