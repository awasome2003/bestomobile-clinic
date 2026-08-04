import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Animated, LayoutChangeEvent } from 'react-native';
import { Camera } from 'react-native-vision-camera';
import RNFS from 'react-native-fs';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Spinner } from '../ui';
import { MAX_SCAN_PHOTOS, SCAN_POSITIONS } from '../../constants/dentalScanGuide';

// Fallback if layout hasn't measured yet
const FALLBACK_HEIGHT = 380;

interface ScannerViewProps {
  cameraRef: React.RefObject<Camera>;
  device: any;
  onPhotoCapture: (base64: string, path: string) => Promise<void>;
  flashOn: boolean;
  onToggleFlash: () => void;
  onFlipCamera: () => void;
  photoCount: number;
  colors: any;
  voiceEnabled?: boolean;
  onToggleVoice?: () => void;
}

export function ScannerView({
  cameraRef, device, onPhotoCapture,
  flashOn, onToggleFlash, onFlipCamera,
  photoCount, colors, voiceEnabled, onToggleVoice,
}: ScannerViewProps) {
  const [viewState, setViewState] = useState<'live' | 'scanning' | 'complete'>('live');
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [scannerSize, setScannerSize] = useState({ w: 0, h: 0 });
  const pulseAnim = useRef(new Animated.Value(0.4)).current;
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  // Responsive guide dimensions (65% width, 50% height of scanner)
  const guideW = scannerSize.w ? Math.round(scannerSize.w * 0.65) : 260;
  const guideH = scannerSize.h ? Math.round(scannerSize.h * 0.50) : 180;
  const measuredHeight = scannerSize.h || FALLBACK_HEIGHT;

  const onScannerLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setScannerSize({ w: width, h: height });
  }, []);

  // Pulse animation for guide corners
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.4, duration: 1500, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [pulseAnim]);

  const scanTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, measuredHeight],
  });

  const handleCapture = useCallback(async () => {
    if (!cameraRef.current || capturing || photoCount >= MAX_SCAN_PHOTOS) return;
    setCapturing(true);

    try {
      const photo = await cameraRef.current.takePhoto({ flash: flashOn ? 'on' : 'off' });
      const base64 = await RNFS.readFile(photo.path, 'base64');

      setPreviewUri(`file://${photo.path}`);
      setViewState('scanning');

      // Scan animation + upload in parallel
      const animPromise = new Promise<void>(resolve => {
        scanLineAnim.setValue(0);
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 2500,
          useNativeDriver: true,
        }).start(() => resolve());
      });

      const uploadPromise = onPhotoCapture(base64, photo.path);

      await Promise.all([animPromise, uploadPromise]);

      setViewState('complete');
      setTimeout(() => {
        setViewState('live');
        setPreviewUri(null);
      }, 1000);
    } catch {
      setViewState('live');
      setPreviewUri(null);
    } finally {
      setCapturing(false);
    }
  }, [cameraRef, capturing, flashOn, photoCount, scanLineAnim, onPhotoCapture]);

  const canCapture = photoCount < MAX_SCAN_PHOTOS;

  const currentPosition = SCAN_POSITIONS[Math.min(photoCount, SCAN_POSITIONS.length - 1)];

  return (
    <View style={sc.wrapper}>
      {/* Scanner viewport — flex fills available space */}
      <View style={sc.container} onLayout={onScannerLayout}>
        {/* Camera / Preview layer */}
        {viewState === 'live' && device ? (
          <Camera ref={cameraRef} style={StyleSheet.absoluteFill} device={device} isActive photo />
        ) : (viewState === 'scanning' || viewState === 'complete') && previewUri ? (
          <Image source={{ uri: previewUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <View style={[StyleSheet.absoluteFill, sc.noCamera]}>
            <MaterialCommunityIcons name="camera-off" size={32} color="#555" />
            <Text style={{ color: '#555', marginTop: 8 }}>Camera not available</Text>
          </View>
        )}

        {/* Guide overlay (live mode only) */}
        {viewState === 'live' && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View style={sc.overlayTop} />
            <View style={[sc.overlayMiddle, { height: guideH }]}>
              <View style={sc.overlaySide} />
              <View style={{ width: guideW, height: guideH }}>
                <Animated.View style={[StyleSheet.absoluteFill, { opacity: pulseAnim }]}>
                  <View style={[sc.corner, sc.cornerTL]} />
                  <View style={[sc.corner, sc.cornerTR]} />
                  <View style={[sc.corner, sc.cornerBL]} />
                  <View style={[sc.corner, sc.cornerBR]} />
                </Animated.View>
                <View style={sc.crosshair}>
                  <View style={[sc.crosshairLine, sc.crosshairH]} />
                  <View style={[sc.crosshairLine, sc.crosshairV]} />
                </View>
              </View>
              <View style={sc.overlaySide} />
            </View>
            <View style={sc.overlayBottom}>
              <Text style={sc.guideText}>
                {currentPosition ? currentPosition.label : 'Open wide & position your teeth inside the frame'}
              </Text>
            </View>
          </View>
        )}

        {/* Scan line animation */}
        {viewState === 'scanning' && (
          <>
            <Animated.View style={[sc.scanLine, { transform: [{ translateY: scanTranslateY }] }]} />
            <View style={sc.scanningLabelWrap}>
              <View style={sc.scanningPill}>
                <Spinner size="small" />
                <Text style={sc.scanningText}>Detecting dental features...</Text>
              </View>
            </View>
          </>
        )}

        {/* Scan complete overlay */}
        {viewState === 'complete' && (
          <View style={sc.completeOverlay}>
            <MaterialCommunityIcons name="check-circle" size={56} color="#00e676" />
            <Text style={sc.completeText}>Scan Complete!</Text>
          </View>
        )}

        {/* Voice toggle (top-left) */}
        {onToggleVoice && (
          <TouchableOpacity onPress={onToggleVoice} style={sc.voiceBtn} activeOpacity={0.7}>
            <MaterialCommunityIcons
              name={voiceEnabled ? 'volume-high' : 'volume-off'}
              size={20} color="#fff"
            />
          </TouchableOpacity>
        )}

        {/* Controls bar */}
        {viewState === 'live' && canCapture && (
          <View style={sc.controls}>
            <TouchableOpacity onPress={onToggleFlash} style={sc.controlBtn}>
              <MaterialCommunityIcons name={flashOn ? 'flash' : 'flash-off'} size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleCapture} disabled={capturing} style={sc.mainCaptureBtn}>
              {capturing ? (
                <Spinner size="small" />
              ) : (
                <View style={sc.mainCaptureBtnInner} />
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={onFlipCamera} style={sc.controlBtn}>
              <MaterialCommunityIcons name="camera-flip-outline" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Position progress dots */}
      <View style={sc.positionRow}>
        {SCAN_POSITIONS.map((pos, i) => (
          <View
            key={pos.id}
            style={[
              sc.positionDot,
              i < photoCount && sc.positionDone,
              i === photoCount && sc.positionActive,
            ]}
          >
            {i < photoCount && (
              <MaterialCommunityIcons name="check" size={12} color="#059669" />
            )}
            <Text style={[
              sc.positionLabel,
              i < photoCount && sc.positionLabelDone,
              i === photoCount && sc.positionLabelActive,
            ]}>
              {pos.label}
            </Text>
          </View>
        ))}
      </View>

      {/* Instruction bar */}
      {currentPosition && viewState === 'live' && (
        <View style={sc.instructionBar}>
          <Text style={sc.instructionTitle}>{currentPosition.label}</Text>
          <Text style={sc.instructionSub}>{currentPosition.voiceInstruction.split('.')[0]}</Text>
        </View>
      )}
    </View>
  );
}

const sc = StyleSheet.create({
  wrapper: {
    // Outer wrapper holding scanner + dots + instruction
  },
  container: {
    aspectRatio: 4 / 3,
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  noCamera: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111',
  },
  overlayTop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  overlayMiddle: {
    flexDirection: 'row',
  },
  overlaySide: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  overlayBottom: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    paddingTop: 14,
  },
  corner: {
    position: 'absolute',
    width: 34,
    height: 34,
  },
  cornerTL: {
    top: 0, left: 0,
    borderTopWidth: 3, borderLeftWidth: 3,
    borderTopLeftRadius: 16,
    borderColor: '#00e5ff',
  },
  cornerTR: {
    top: 0, right: 0,
    borderTopWidth: 3, borderRightWidth: 3,
    borderTopRightRadius: 16,
    borderColor: '#00e5ff',
  },
  cornerBL: {
    bottom: 0, left: 0,
    borderBottomWidth: 3, borderLeftWidth: 3,
    borderBottomLeftRadius: 16,
    borderColor: '#00e5ff',
  },
  cornerBR: {
    bottom: 0, right: 0,
    borderBottomWidth: 3, borderRightWidth: 3,
    borderBottomRightRadius: 16,
    borderColor: '#00e5ff',
  },
  crosshair: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -10,
    marginLeft: -10,
    width: 20,
    height: 20,
  },
  crosshairLine: {
    position: 'absolute',
    backgroundColor: 'rgba(0,229,255,0.3)',
  },
  crosshairH: {
    top: 9,
    left: 0,
    right: 0,
    height: 1,
  },
  crosshairV: {
    left: 9,
    top: 0,
    bottom: 0,
    width: 1,
  },
  guideText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  scanLine: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 2,
    backgroundColor: '#00e5ff',
    shadowColor: '#00e5ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 5,
  },
  scanningLabelWrap: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  scanningPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  scanningText: {
    color: '#00e5ff',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 8,
  },
  completeOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeText: {
    color: '#00e676',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 8,
  },
  voiceBtn: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  controlBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainCaptureBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainCaptureBtnInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#fff',
  },
  // Position progress dots
  positionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#000',
  },
  positionDot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  positionDone: {
    backgroundColor: 'rgba(16,185,129,0.15)',
  },
  positionActive: {
    backgroundColor: 'rgba(0,229,255,0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(0,229,255,0.4)',
  },
  positionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.4)',
  },
  positionLabelDone: {
    color: '#059669',
  },
  positionLabelActive: {
    color: '#00e5ff',
  },
  // Instruction bar
  instructionBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#111',
    alignItems: 'center',
  },
  instructionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
  instructionSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 2,
    textAlign: 'center',
  },
});
