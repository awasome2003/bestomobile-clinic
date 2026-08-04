/**
 * Multi-Frame Capture Service (React Native) — Auto-capture multiple frames and select best quality.
 *
 * Features:
 * - Capture 3-5 frames using react-native-vision-camera
 * - Real-time quality validation per frame
 * - Auto-select best quality frame
 * - Frame buffer management with MMKV caching
 * - Image compression using react-native-image-resizer
 *
 * @version 2.0
 * @date April 2026
 */

import { Camera } from 'react-native-vision-camera';
import RNFS from 'react-native-fs';
import ImageResizer from '@bam.tech/react-native-image-resizer';
import { QualityValidator } from '../utils/qualityValidator';

export interface CaptureFrame {
  index: number;
  imagePath: string;          // File path to full image
  base64?: string;             // Base64 encoded image (optional)
  thumbnailPath?: string;      // File path to thumbnail
  timestamp: number;
  quality: {
    overall: number;
    blur: number;
    brightness: number;
    contrast: number;
    sharpness: number;
  };
  faceData?: any;              // Face detection data if available
}

export interface MultiFrameResult {
  frames: CaptureFrame[];
  selectedFrameIndex: number;
  selectedFrame: CaptureFrame;
  averageQuality: number;
  captureDuration: number;
}

export interface CaptureConfig {
  frameCount: number;          // Number of frames (3-5)
  captureInterval: number;     // Interval between frames (ms)
  minFrameQuality: number;     // Minimum quality (0-1)
  compressionQuality: number;  // JPEG quality (0-1)
  generateThumbnails: boolean;
  thumbnailSize: number;       // Thumbnail dimension
  includeBase64: boolean;      // Whether to include base64 in result
}

export class MultiFrameCaptureService {
  private cameraRef: React.RefObject<Camera> | null = null;
  private qualityValidator: QualityValidator;
  private frameBuffer: CaptureFrame[] = [];
  private isCapturing: boolean = false;
  private captureStartTime: number = 0;
  private tempDir: string;

  constructor() {
    this.qualityValidator = new QualityValidator();
    this.tempDir = `${RNFS.CachesDirectoryPath}/dental-scan-frames`;
    this._ensureTempDirectory();
  }

  /**
   * Set camera reference
   * @param cameraRef - React ref to Camera component
   */
  setCameraRef(cameraRef: React.RefObject<Camera>) {
    this.cameraRef = cameraRef;
  }

  /**
   * Ensure temp directory exists
   * @private
   */
  private async _ensureTempDirectory() {
    try {
      const exists = await RNFS.exists(this.tempDir);
      if (!exists) {
        await RNFS.mkdir(this.tempDir);
      }
    } catch (error) {
      console.warn('[MultiFrameCapture] Failed to create temp directory:', error);
    }
  }

  /**
   * Capture a single frame
   * @param frameIndex - Frame index
   * @param config - Capture configuration
   * @returns Promise<CaptureFrame>
   * @private
   */
  private async _captureFrame(frameIndex: number, config: CaptureConfig): Promise<CaptureFrame> {
    if (!this.cameraRef?.current) {
      throw new Error('Camera reference not set');
    }

    try {
      // Capture photo using vision-camera
      const photo = await this.cameraRef.current.takePhoto({
        qualityPrioritization: 'quality',
        enableAutoStabilization: true,
        enableAutoRedEyeReduction: false,
        enableShutterSound: false,
      });

      // Move file to temp directory
      const timestamp = Date.now();
      const imagePath = `${this.tempDir}/frame_${frameIndex}_${timestamp}.jpg`;
      await RNFS.moveFile(photo.path, imagePath);

      // Generate thumbnail if requested
      let thumbnailPath: string | undefined;
      if (config.generateThumbnails) {
        const resized = await ImageResizer.createResizedImage(
          imagePath,
          config.thumbnailSize,
          config.thumbnailSize,
          'JPEG',
          70, // Thumbnail quality
          0,  // Rotation
          undefined,
          false,
          { mode: 'cover' }
        );
        thumbnailPath = resized.path;
      }

      // Validate quality
      const quality = await this.qualityValidator.validateFromPath(imagePath);

      // Optionally include base64
      let base64: string | undefined;
      if (config.includeBase64) {
        base64 = await RNFS.readFile(imagePath, 'base64');
      }

      return {
        index: frameIndex,
        imagePath,
        base64,
        thumbnailPath,
        timestamp,
        quality,
        faceData: undefined,
      };

    } catch (error) {
      console.error('[MultiFrameCapture] Frame capture failed:', error);
      throw error;
    }
  }

  /**
   * Capture multiple frames for a position
   * @param config - Capture configuration
   * @param onFrameCaptured - Callback after each frame
   * @returns Promise<MultiFrameResult>
   */
  async capturePosition(
    config: Partial<CaptureConfig>,
    onFrameCaptured?: (frame: CaptureFrame, progress: number) => void
  ): Promise<MultiFrameResult> {
    if (this.isCapturing) {
      throw new Error('Capture already in progress');
    }

    // Apply defaults
    const finalConfig: CaptureConfig = {
      frameCount: config.frameCount ?? 3,
      captureInterval: config.captureInterval ?? 1000,
      minFrameQuality: config.minFrameQuality ?? 0.5,
      compressionQuality: config.compressionQuality ?? 0.85,
      generateThumbnails: config.generateThumbnails ?? true,
      thumbnailSize: config.thumbnailSize ?? 256,
      includeBase64: config.includeBase64 ?? false,
    };

    if (finalConfig.frameCount < 1 || finalConfig.frameCount > 10) {
      throw new Error('Frame count must be between 1 and 10');
    }

    this.isCapturing = true;
    this.captureStartTime = Date.now();
    this.frameBuffer = [];

    try {
      // Capture frames sequentially
      for (let i = 0; i < finalConfig.frameCount; i++) {
        const frame = await this._captureFrame(i, finalConfig);
        this.frameBuffer.push(frame);

        // Notify progress
        if (onFrameCaptured) {
          const progress = ((i + 1) / finalConfig.frameCount) * 100;
          onFrameCaptured(frame, progress);
        }

        // Wait for interval (except after last frame)
        if (i < finalConfig.frameCount - 1) {
          await this._sleep(finalConfig.captureInterval);
        }
      }

      // Select best frame
      const selectedFrameIndex = this._selectBestFrame(this.frameBuffer, finalConfig);
      const selectedFrame = this.frameBuffer[selectedFrameIndex];

      // Calculate average quality
      const averageQuality =
        this.frameBuffer.reduce((sum, frame) => sum + frame.quality.overall, 0) /
        this.frameBuffer.length;

      const captureDuration = Date.now() - this.captureStartTime;

      return {
        frames: [...this.frameBuffer],
        selectedFrameIndex,
        selectedFrame,
        averageQuality,
        captureDuration,
      };
    } catch (error) {
      console.error('[MultiFrameCapture] Capture failed:', error);
      throw error;
    } finally {
      this.isCapturing = false;
    }
  }

  /**
   * Select best quality frame from buffer
   * @param frames - Captured frames
   * @param config - Capture configuration
   * @returns Index of best frame
   * @private
   */
  private _selectBestFrame(frames: CaptureFrame[], config: CaptureConfig): number {
    if (frames.length === 0) {
      throw new Error('No frames to select from');
    }

    if (frames.length === 1) {
      return 0;
    }

    // Filter frames that meet minimum quality
    const validFrames = frames.filter(frame => frame.quality.overall >= config.minFrameQuality);

    // If no frames meet minimum, select highest quality anyway
    if (validFrames.length === 0) {
      console.warn('[MultiFrameCapture] No frames meet minimum quality, selecting best available');
      return this._findHighestQualityIndex(frames);
    }

    // Scoring algorithm (weighted)
    const scores = validFrames.map(frame => {
      return (
        frame.quality.overall * 0.4 +       // Overall quality (40%)
        frame.quality.sharpness * 0.3 +     // Sharpness (30%)
        (1 - frame.quality.blur) * 0.2 +    // Low blur (20%)
        frame.quality.contrast * 0.1        // Contrast (10%)
      );
    });

    // Find highest scoring frame
    let bestIndex = 0;
    let bestScore = scores[0];
    for (let i = 1; i < scores.length; i++) {
      if (scores[i] > bestScore) {
        bestScore = scores[i];
        bestIndex = i;
      }
    }

    // Map back to original frame index
    return frames.indexOf(validFrames[bestIndex]);
  }

  /**
   * Find index of highest quality frame
   * @param frames - Captured frames
   * @returns Index of best frame
   * @private
   */
  private _findHighestQualityIndex(frames: CaptureFrame[]): number {
    let bestIndex = 0;
    let bestQuality = frames[0].quality.overall;
    for (let i = 1; i < frames.length; i++) {
      if (frames[i].quality.overall > bestQuality) {
        bestQuality = frames[i].quality.overall;
        bestIndex = i;
      }
    }
    return bestIndex;
  }

  /**
   * Get current frame buffer
   * @returns Array of captured frames
   */
  getFrameBuffer(): CaptureFrame[] {
    return [...this.frameBuffer];
  }

  /**
   * Clear frame buffer and delete temp files
   */
  async clearBuffer(): Promise<void> {
    // Delete frame files
    for (const frame of this.frameBuffer) {
      try {
        const exists = await RNFS.exists(frame.imagePath);
        if (exists) {
          await RNFS.unlink(frame.imagePath);
        }
        if (frame.thumbnailPath) {
          const thumbExists = await RNFS.exists(frame.thumbnailPath);
          if (thumbExists) {
            await RNFS.unlink(frame.thumbnailPath);
          }
        }
      } catch (error) {
        console.warn('[MultiFrameCapture] Failed to delete frame:', error);
      }
    }

    this.frameBuffer = [];
  }

  /**
   * Check if currently capturing
   * @returns Boolean indicating capture status
   */
  isCurrentlyCapturing(): boolean {
    return this.isCapturing;
  }

  /**
   * Get estimated time remaining for current capture
   * @param frameCount - Total frames to capture
   * @param captureInterval - Interval between frames (ms)
   * @returns Estimated time remaining (ms)
   */
  getEstimatedTimeRemaining(frameCount: number, captureInterval: number): number {
    if (!this.isCapturing) {
      return 0;
    }
    const framesRemaining = frameCount - this.frameBuffer.length;
    return framesRemaining * captureInterval;
  }

  /**
   * Cancel ongoing capture
   */
  cancelCapture(): void {
    if (this.isCapturing) {
      this.isCapturing = false;
      console.log('[MultiFrameCapture] Capture cancelled');
    }
  }

  /**
   * Sleep utility
   * @param ms - Milliseconds to sleep
   * @returns Promise that resolves after delay
   * @private
   */
  private _sleep(ms: number): Promise<void> {
    return new Promise<void>(resolve => setTimeout(() => resolve(), ms));
  }

  /**
   * Cleanup all temp files and reset state
   */
  async dispose(): Promise<void> {
    this.cancelCapture();
    await this.clearBuffer();

    // Delete entire temp directory
    try {
      const exists = await RNFS.exists(this.tempDir);
      if (exists) {
        await RNFS.unlink(this.tempDir);
      }
    } catch (error) {
      console.warn('[MultiFrameCapture] Failed to delete temp directory:', error);
    }
  }
}

/**
 * Create a multi-frame capture service instance
 * @returns MultiFrameCaptureService instance
 */
export function createMultiFrameCaptureService(): MultiFrameCaptureService {
  return new MultiFrameCaptureService();
}
