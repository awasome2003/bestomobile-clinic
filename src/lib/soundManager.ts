/**
 * Sound Manager - Scanner sound effects using expo-av
 * Manages audio playback for scanner events
 */

import { Audio } from 'expo-av';

export enum ScannerSound {
  COUNTDOWN_TICK = 'countdownTick',
  CAPTURE = 'shutter',
  SUCCESS = 'success',
  TRANSITION = 'whoosh',
  COMPLETE = 'complete',
}

/**
 * SoundManager Class
 * Manages loading and playback of scanner sound effects
 */
class SoundManager {
  private sounds: Map<ScannerSound, Audio.Sound> = new Map();
  private enabled: boolean = true;
  private initialized: boolean = false;

  /**
   * Initialize audio session and preload sounds
   */
  async init(): Promise<void> {
    if (this.initialized) return;

    try {
      // Set audio mode for playback
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true, // Play even in silent mode
        staysActiveInBackground: false,
        shouldDuckAndroid: true, // Lower other audio
      });

      // Preload sound effects (using bundled assets)
      // Note: These would be actual sound files in assets/sounds/
      // For now, using silent placeholders - replace with real sound files
      await this.loadSound(ScannerSound.COUNTDOWN_TICK, require('../../assets/sounds/tick.mp3'));
      await this.loadSound(ScannerSound.CAPTURE, require('../../assets/sounds/shutter.mp3'));
      await this.loadSound(ScannerSound.SUCCESS, require('../../assets/sounds/success.mp3'));
      await this.loadSound(ScannerSound.TRANSITION, require('../../assets/sounds/whoosh.mp3'));
      await this.loadSound(ScannerSound.COMPLETE, require('../../assets/sounds/complete.mp3'));

      this.initialized = true;
      console.log('[SoundManager] Initialized with', this.sounds.size, 'sounds');
    } catch (error) {
      console.error('[SoundManager] Initialization failed:', error);
      this.initialized = false;
    }
  }

  /**
   * Load a sound file
   */
  private async loadSound(soundName: ScannerSound, source: any): Promise<void> {
    try {
      const { sound } = await Audio.Sound.createAsync(source, {
        shouldPlay: false,
        volume: 0.8,
      });

      this.sounds.set(soundName, sound);
    } catch (error) {
      console.warn(`[SoundManager] Failed to load sound: ${soundName}`, error);
    }
  }

  /**
   * Play a sound by name
   */
  async play(soundName: ScannerSound): Promise<void> {
    if (!this.enabled || !this.initialized) return;

    try {
      const sound = this.sounds.get(soundName);
      if (!sound) {
        console.warn(`[SoundManager] Sound not found: ${soundName}`);
        return;
      }

      // Rewind to start and play
      await sound.setPositionAsync(0);
      await sound.playAsync();
    } catch (error) {
      console.warn(`[SoundManager] Failed to play sound: ${soundName}`, error);
    }
  }

  /**
   * Enable/disable all sounds
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /**
   * Check if sounds are enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Unload all sounds
   */
  async unloadAll(): Promise<void> {
    for (const [name, sound] of this.sounds) {
      try {
        await sound.unloadAsync();
      } catch (error) {
        console.warn(`[SoundManager] Failed to unload sound: ${name}`, error);
      }
    }
    this.sounds.clear();
    this.initialized = false;
  }
}

// Singleton instance
export const soundManager = new SoundManager();

export default soundManager;
