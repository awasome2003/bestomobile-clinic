/**
 * Voice Guidance Hook — wraps react-native-tts for dental scan voice instructions.
 *
 * Features:
 * - Start/stop speech with overlap prevention
 * - Mute toggle (persisted in state, not storage)
 * - Silent degradation if TTS unavailable
 * - Natural voice mode with optimized TTS parameters
 * - Variable encouragement phrases for conversational tone
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import Tts from 'react-native-tts';

export function useVoiceGuidance(naturalMode = true) {
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [ttsAvailable, setTtsAvailable] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const initializeTts = async () => {
      try {
        // Check if TTS engine is available
        const voices = await Tts.voices();
        if (!voices || voices.length === 0) {
          console.warn('[TTS] No TTS voices available on this device');
          setTtsAvailable(false);
          return;
        }

        // ENHANCED: Natural voice parameters
        if (naturalMode) {
          await Tts.setDefaultRate(0.52); // Slightly faster for conversational feel
          await Tts.setDefaultPitch(1.05); // Slightly higher, friendlier tone
          await Tts.setIgnoreSilentSwitch(true); // Play even on silent mode
        } else {
          await Tts.setDefaultRate(0.5);
          await Tts.setDefaultPitch(1.0);
        }

        await Tts.setDefaultLanguage('en-US');
        await Tts.setDucking(true); // Lower background audio during speech

        setTtsAvailable(true);
        console.log(`[TTS] Initialized successfully (natural mode: ${naturalMode})`);
      } catch (error) {
        console.warn('[TTS] Initialization failed:', error);
        setTtsAvailable(false);
      }
    };

    initializeTts();

    return () => {
      try { Tts.stop(); } catch { /* noop */ }
    };
  }, [naturalMode]);

  const speak = useCallback(
    (text: string) => {
      if (!voiceEnabled || !text || !ttsAvailable) return;
      try {
        Tts.stop();
        Tts.speak(text);
        console.log('[TTS] Speaking:', text);
      } catch (error) {
        console.warn('[TTS] Speak failed:', error);
      }
    },
    [voiceEnabled, ttsAvailable],
  );

  const stop = useCallback(() => {
    try { Tts.stop(); } catch { /* noop */ }
  }, []);

  const toggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      if (prev) {
        try { Tts.stop(); } catch { /* noop */ }
      }
      return !prev;
    });
  }, []);

  const speakCountdown = useCallback(
    (n: number) => { speak(String(n)); },
    [speak],
  );

  const speakFeedback = useCallback(
    (feedback: string) => { speak(feedback); },
    [speak],
  );

  // NEW: Natural speak with variable encouragement
  const speakNatural = useCallback(
    (text: string, variableEncouragement = true) => {
      if (!voiceEnabled || !text || !ttsAvailable) return;

      const encouragements = [
        'Great! ',
        'Excellent! ',
        'Perfect! ',
        'Wonderful! ',
        'Awesome! ',
        '', // Sometimes no prefix for variety
      ];

      const prefix =
        variableEncouragement && Math.random() > 0.5
          ? encouragements[Math.floor(Math.random() * encouragements.length)]
          : '';

      try {
        Tts.stop();
        Tts.speak(prefix + text);
        console.log('[TTS] Speaking (natural):', prefix + text);
      } catch (error) {
        console.warn('[TTS] Speak failed:', error);
      }
    },
    [voiceEnabled, ttsAvailable],
  );

  return {
    voiceEnabled,
    ttsAvailable,
    toggleVoice,
    speak,
    stop,
    speakCountdown,
    speakFeedback,
    speakNatural, // NEW
  };
}
