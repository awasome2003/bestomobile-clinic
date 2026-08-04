# Scanner Sound Assets

## Required Sound Files

The immersive scanner requires the following sound effect files in this directory:

### Files Needed

1. **tick.mp3** - Countdown tick sound
   - Duration: ~100ms
   - Type: Short beep or click
   - Use: Plays during 3-2-1 countdown

2. **shutter.mp3** - Camera shutter sound
   - Duration: ~200ms
   - Type: Camera shutter click
   - Use: Plays when photo is captured

3. **success.mp3** - Success/validation sound
   - Duration: ~500ms
   - Type: Pleasant chime or ascending tone
   - Use: Plays on successful capture validation

4. **whoosh.mp3** - Transition swoosh
   - Duration: ~800ms
   - Type: Swoosh or swipe sound
   - Use: Plays during position transitions

5. **complete.mp3** - Scan complete sound
   - Duration: ~1000ms
   - Type: Completion jingle or success melody
   - Use: Plays when all positions captured

## Sound Specifications

- **Format:** MP3 (iOS/Android compatible)
- **Sample Rate:** 44.1kHz
- **Bit Rate:** 128kbps (sufficient for UI sounds)
- **Channels:** Mono (stereo not needed for UI effects)
- **Volume:** Normalized to -6dB to prevent clipping

## Temporary Solution

If sound files are not available immediately:

1. **Option 1:** Use silent placeholder files
   ```bash
   # Create silent MP3 files
   ffmpeg -f lavfi -i anullsrc=r=44100:cl=mono -t 1 -q:a 9 -acodec libmp3lame tick.mp3
   ```

2. **Option 2:** Comment out soundManager.init() in DentalScanExperience.tsx to disable sounds

3. **Option 3:** Use free sound effects from:
   - Freesound.org
   - Zapsplat.com
   - BBC Sound Effects Library

## Production Recommendations

For a professional feel, consider commissioning custom sound design that matches your brand identity. Sound effects should be:
- Non-intrusive
- Pleasant to hear repeatedly
- Distinct enough to provide clear feedback
- Consistent in volume levels

## Integration

The soundManager automatically preloads these files during initialization:

```typescript
// In soundManager.ts
await this.loadSound(ScannerSound.COUNTDOWN_TICK, require('./sounds/tick.mp3'));
await this.loadSound(ScannerSound.CAPTURE, require('./sounds/shutter.mp3'));
// ... etc
```

Once files are added to this directory, rebuild the app to bundle them.
