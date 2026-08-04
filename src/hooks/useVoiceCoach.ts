/**
 * useVoiceCoach Hook - Natural voice guidance with timing synchronization
 * Mobile version using react-native-tts
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import Tts from 'react-native-tts';

interface VoiceCoachOptions {
  enabled?: boolean;
  rate?: number;
  pitch?: number;
}

/**
 * useVoiceCoach Hook
 * Manages TTS playback, voice state, and visual sync for immersive experience
 */
export function useVoiceCoach(enabled = true, options: VoiceCoachOptions = {}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentMessage, setCurrentMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isSupported, setIsSupported] = useState(true);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef(0);

  // Initialize TTS with natural parameters
  useEffect(() => {
    const initTts = async () => {
      try {
        // Set natural voice parameters
        await Tts.setDefaultRate(options.rate || 0.52); // Slightly faster than default
        await Tts.setDefaultPitch(options.pitch || 1.05); // Slightly higher, friendlier
        await Tts.setIgnoreSilentSwitch(true); // Play even on silent mode
        await Tts.setDucking(true); // Lower background audio

        // Set default voice (optional)
        const voices = await Tts.voices();
        const enVoices = voices.filter((v: any) => v.language.startsWith('en'));
        if (enVoices.length > 0) {
          await Tts.setDefaultVoice(enVoices[0].id);
        }

        setIsSupported(true);
      } catch (error) {
        console.warn('[VoiceCoach] TTS initialization failed:', error);
        setIsSupported(false);
      }
    };

    initTts();

    // Listen to TTS events
    const startListener = Tts.addEventListener('tts-start', () => {
      setIsPlaying(true);
    });

    const finishListener = Tts.addEventListener('tts-finish', () => {
      setIsPlaying(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    });

    const cancelListener = Tts.addEventListener('tts-cancel', () => {
      setIsPlaying(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    });

    return () => {
      // Cleanup listeners
      startListener.remove();
      finishListener.remove();
      cancelListener.remove();
      stop();
    };
  }, [options.rate, options.pitch]);

  /**
   * Speak a message with natural voice and track state
   */
  const speak = useCallback(
    async (message: string): Promise<void> => {
      if (!enabled || !isSupported) {
        console.warn('[VoiceCoach] Voice not supported or disabled');
        return Promise.resolve();
      }

      // Stop any ongoing speech
      stop();

      // Set new message
      setCurrentMessage(message);
      setProgress(0);

      // Estimate duration (rough: ~150 words per minute)
      const wordCount = message.split(' ').length;
      const estimatedDuration = (wordCount / 150) * 60 * 1000; // milliseconds
      setDuration(estimatedDuration);

      // Start progress tracking
      startTimeRef.current = Date.now();
      intervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTimeRef.current;
        const newProgress = Math.min(1, elapsed / estimatedDuration);
        setProgress(newProgress);

        if (newProgress >= 1) {
          clearInterval(intervalRef.current!);
          intervalRef.current = null;
        }
      }, 50);

      // Speak with TTS
      return new Promise((resolve) => {
        try {
          Tts.speak(message);

          // Auto-stop after estimated duration + buffer
          timeoutRef.current = setTimeout(() => {
            setIsPlaying(false);
            if (intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
            }
            resolve();
          }, estimatedDuration + 500);
        } catch (error) {
          console.error('[VoiceCoach] Speak error:', error);
          setIsPlaying(false);
          resolve();
        }
      });
    },
    [enabled, isSupported]
  );

  /**
   * Stop current speech
   */
  const stop = useCallback(() => {
    try {
      Tts.stop();
    } catch (error) {
      console.warn('[VoiceCoach] Stop error:', error);
    }

    setIsPlaying(false);
    setCurrentMessage('');
    setProgress(0);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  /**
   * Speak with natural variation (adds random encouragement prefix)
   */
  const speakNatural = useCallback(
    (message: string, variableEncouragement = true): Promise<void> => {
      if (!variableEncouragement) {
        return speak(message);
      }

      const encouragements = [
        'Great! ',
        'Excellent! ',
        'Perfect! ',
        'Wonderful! ',
        'Awesome! ',
        '', // Sometimes no prefix
      ];

      const prefix =
        Math.random() > 0.5
          ? encouragements[Math.floor(Math.random() * encouragements.length)]
          : '';

      return speak(prefix + message);
    },
    [speak]
  );

  /**
   * Speak a sequence of messages with delays
   */
  const speakSequence = useCallback(
    async (messages: string[], delayBetween = 500): Promise<void> => {
      for (const message of messages) {
        await speak(message);
        if (delayBetween > 0) {
          await new Promise((resolve) => setTimeout(resolve, delayBetween));
        }
      }
    },
    [speak]
  );

  /**
   * Quick feedback sound (short message, higher priority)
   */
  const speakFeedback = useCallback(
    (message: string): Promise<void> => {
      // Interrupt current speech for feedback
      stop();
      return speak(message);
    },
    [speak, stop]
  );

  return {
    // State
    isPlaying,
    currentMessage,
    progress,
    duration,
    isSupported,

    // Actions
    speak,
    speakNatural,
    speakSequence,
    speakFeedback,
    stop,
  };
}

export default useVoiceCoach;
