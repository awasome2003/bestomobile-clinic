import React, { useCallback, useRef, useState } from 'react';
import { View, StyleSheet, PanResponder, Image, TouchableOpacity } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { launchImageLibrary } from 'react-native-image-picker';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../ui/Text';
import { Chip } from '../ui/Chip';
import { Button } from '../ui/Button';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  value: string; // base64 dataUrl or empty
  onChange: (dataUrl: string) => void;
  doctorName?: string;
  doctorSpecialization?: string;
}

type Mode = 'draw' | 'upload';

export function SignaturePad({ value, onChange, doctorName, doctorSpecialization }: Props) {
  const { colors, radius: r } = useTheme();
  const [mode, setMode] = useState<Mode>('draw');
  const [paths, setPaths] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState('');
  const canvasRef = useRef<View>(null);

  // PanResponder for draw mode
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        setCurrentPath(`M${locationX.toFixed(1)},${locationY.toFixed(1)}`);
      },
      onPanResponderMove: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        setCurrentPath((prev) => `${prev} L${locationX.toFixed(1)},${locationY.toFixed(1)}`);
      },
      onPanResponderRelease: () => {
        if (currentPath) {
          setPaths((prev) => {
            const updated = [...prev, currentPath];
            // Mark as signed (store SVG paths as a marker — actual capture happens on complete)
            onChange(`svg:${updated.join('|')}`);
            return updated;
          });
          setCurrentPath('');
        }
      },
    }),
  ).current;

  const handleClear = useCallback(() => {
    setPaths([]);
    setCurrentPath('');
    onChange('');
  }, [onChange]);

  const handleUpload = useCallback(async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        includeBase64: true,
        quality: 0.8,
        maxWidth: 600,
        maxHeight: 300,
      });
      if (result.didCancel || !result.assets?.length) return;
      const asset = result.assets[0];
      if (asset.base64) {
        onChange(`data:${asset.type || 'image/png'};base64,${asset.base64}`);
      }
    } catch {
      // Silent
    }
  }, [onChange]);

  const handleRemoveUpload = useCallback(() => {
    onChange('');
  }, [onChange]);

  const isUploadedImage = value.startsWith('data:image');
  const hasSvgPaths = value.startsWith('svg:') || paths.length > 0;

  return (
    <View>
      {/* Mode Tabs */}
      <View style={styles.modeTabs}>
        <Chip label="Draw" selected={mode === 'draw'} onPress={() => setMode('draw')} />
        <Chip label="Upload" selected={mode === 'upload'} onPress={() => setMode('upload')} />
      </View>

      {mode === 'draw' ? (
        <View>
          <View
            ref={canvasRef}
            style={[styles.canvas, { borderColor: colors.border, borderRadius: r.md, backgroundColor: colors.backgroundSecondary }]}
            {...panResponder.panHandlers}
          >
            <Svg width="100%" height="100%">
              {paths.map((d, i) => (
                <Path key={i} d={d} stroke={colors.textPrimary} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              ))}
              {currentPath ? (
                <Path d={currentPath} stroke={colors.textPrimary} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              ) : null}
            </Svg>
            {!hasSvgPaths && (
              <View style={styles.placeholder} pointerEvents="none">
                <MaterialCommunityIcons name="draw" size={24} color={colors.textDisabled} />
                <Text variant="caption" color={colors.textDisabled} style={{ marginTop: 4 }}>Sign within the area</Text>
              </View>
            )}
          </View>
          {hasSvgPaths && (
            <TouchableOpacity onPress={handleClear} style={styles.clearBtn}>
              <MaterialCommunityIcons name="eraser" size={16} color={colors.error} />
              <Text variant="caption" color={colors.error} style={{ marginLeft: 4 }}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View>
          {isUploadedImage ? (
            <View style={[styles.uploadPreview, { borderColor: colors.border, borderRadius: r.md }]}>
              <Image source={{ uri: value }} style={styles.previewImage} resizeMode="contain" />
              <TouchableOpacity onPress={handleRemoveUpload} style={[styles.removeBtn, { backgroundColor: colors.errorLight }]}>
                <MaterialCommunityIcons name="close" size={16} color={colors.error} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              onPress={handleUpload}
              style={[styles.uploadArea, { borderColor: colors.primary, borderRadius: r.md }]}
            >
              <MaterialCommunityIcons name="cloud-upload-outline" size={28} color={colors.primary} />
              <Text variant="bodySmall" color={colors.primary} style={{ marginTop: 4 }}>Upload Signature Image</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Doctor Info */}
      {doctorName && (
        <View style={styles.doctorInfo}>
          <View style={[styles.signatureLine, { borderTopColor: colors.textSecondary }]} />
          <Text variant="label" color={colors.textPrimary}>{doctorName}</Text>
          {doctorSpecialization && (
            <Text variant="caption" color={colors.textTertiary}>{doctorSpecialization}</Text>
          )}
          <Text variant="caption" color={colors.textTertiary} style={{ fontStyle: 'italic' }}>Authorized Signatory</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  modeTabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  canvas: {
    height: 140,
    borderWidth: 1,
    overflow: 'hidden',
  },
  placeholder: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  uploadArea: {
    height: 120,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadPreview: {
    height: 120,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  previewImage: { width: '100%', height: '100%' },
  removeBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doctorInfo: {
    alignItems: 'center',
    marginTop: 16,
  },
  signatureLine: {
    width: 180,
    borderTopWidth: 1,
    marginBottom: 6,
  },
});
