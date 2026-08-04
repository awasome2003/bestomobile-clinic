import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import type { AuthStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Text, Button, Card, Chip } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import {
  prescriptionScanApi,
  PrescriptionScanResponse,
  PrescriptionTranslation,
} from '../../api/prescriptionScan.api';

type Props = NativeStackScreenProps<AuthStackParamList, 'PrescriptionScanner'>;

type ScreenState = 'upload' | 'analyzing' | 'result' | 'error';

const LANGUAGES = [
  'English', 'Hindi', 'Marathi', 'Gujarati', 'Tamil', 'Telugu', 'Kannada', 'Bengali',
  'Punjabi', 'Malayalam', 'Urdu', 'Arabic', 'Spanish', 'French', 'Portuguese',
  'German', 'Japanese', 'Korean', 'Mandarin', 'Russian', 'Thai', 'Vietnamese',
  'Indonesian', 'Turkish', 'Italian', 'Dutch', 'Polish', 'Swahili',
];

export function PrescriptionScannerScreen({ navigation }: Props) {
  const { colors, spacing: s } = useTheme();

  const [state, setState] = useState<ScreenState>('upload');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [scanData, setScanData] = useState<PrescriptionScanResponse | null>(null);
  const [translation, setTranslation] = useState<PrescriptionTranslation | null>(null);
  const [translating, setTranslating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showFullTranscription, setShowFullTranscription] = useState(false);

  const pickImage = useCallback((source: 'camera' | 'gallery') => {
    const options = {
      mediaType: 'photo' as const,
      includeBase64: true,
      maxWidth: 2000,
      maxHeight: 2000,
      quality: 0.85 as const,
    };

    const launcher = source === 'camera' ? launchCamera : launchImageLibrary;

    launcher(options, (response) => {
      if (response.didCancel || response.errorCode) return;
      const asset = response.assets?.[0];
      if (!asset?.base64 || !asset?.uri) return;

      setImageUri(asset.uri);
      setImageBase64(asset.base64);
      setTranslation(null);
      handleUpload(asset.base64, asset.type || 'image/jpeg');
    });
  }, []);

  const handleUpload = useCallback(async (base64: string, mimeType: string) => {
    setState('analyzing');
    try {
      const res = await prescriptionScanApi.upload({
        imageData: base64,
        mimeType,
        source: 'mobile_app',
      });

      const data = res.data;
      setScanData(data);

      if (data.status === 'failed') {
        setErrorMsg(data.failureReason || 'Could not read the prescription. Try a clearer image.');
        setState('error');
      } else {
        setState('result');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
      setState('error');
    }
  }, []);

  const handleTranslate = useCallback(async (lang: string) => {
    if (!scanData?.scanId) return;
    setTranslating(true);
    try {
      const res = await prescriptionScanApi.translate(scanData.scanId, lang);
      setTranslation(res.data.translation);
    } catch (err: any) {
      Alert.alert('Translation Failed', err.message || 'Please try again.');
    } finally {
      setTranslating(false);
    }
  }, [scanData]);

  const reset = useCallback(() => {
    setState('upload');
    setImageUri(null);
    setImageBase64(null);
    setScanData(null);
    setTranslation(null);
    setErrorMsg('');
    setShowFullTranscription(false);
  }, []);

  return (
    <SafeScreen>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text variant="h3" style={{ marginLeft: s.md, flex: 1 }}>Prescription Reader</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: s.lg, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Upload State ── */}
        {state === 'upload' && (
          <View>
            <View style={[styles.uploadZone, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <MaterialCommunityIcons name="text-recognition" size={56} color={colors.info} />
              <Text variant="body" color={colors.textSecondary} style={{ marginTop: s.md, textAlign: 'center' }}>
                Photograph a handwritten prescription to get clean, readable text
              </Text>
              <Text variant="caption" color={colors.textTertiary} style={{ marginTop: s.xs, textAlign: 'center' }}>
                Supports any language — English, Hindi, Arabic, Spanish & more
              </Text>
            </View>

            <View style={{ gap: s.sm, marginTop: s.lg }}>
              <Button
                title="Take Photo"
                onPress={() => pickImage('camera')}
                size="lg"
                fullWidth
                icon={<MaterialCommunityIcons name="camera" size={20} color="#fff" />}
              />
              <Button
                title="Choose from Gallery"
                onPress={() => pickImage('gallery')}
                variant="outline"
                size="lg"
                fullWidth
                icon={<MaterialCommunityIcons name="image-outline" size={20} color={colors.primary} />}
              />
            </View>
          </View>
        )}

        {/* ── Analyzing State ── */}
        {state === 'analyzing' && (
          <View style={styles.centerContent}>
            {imageUri && (
              <Image source={{ uri: imageUri }} style={styles.previewSmall} resizeMode="contain" />
            )}
            <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: s.xl }} />
            <Text variant="body" color={colors.textSecondary} style={{ marginTop: s.md, textAlign: 'center' }}>
              Reading prescription...
            </Text>
            <Text variant="caption" color={colors.textTertiary} style={{ marginTop: s.xs, textAlign: 'center' }}>
              This may take a few seconds
            </Text>
          </View>
        )}

        {/* ── Error State ── */}
        {state === 'error' && (
          <View style={styles.centerContent}>
            <MaterialCommunityIcons name="alert-circle-outline" size={56} color={colors.error} />
            <Text variant="body" color={colors.textSecondary} style={{ marginTop: s.md, textAlign: 'center' }}>
              {errorMsg}
            </Text>
            <Button title="Try Again" onPress={reset} style={{ marginTop: s.lg }} />
          </View>
        )}

        {/* ── Result State ── */}
        {state === 'result' && scanData?.result && (
          <View>
            {/* Conversational intro */}
            <View style={[styles.chatBubble, { backgroundColor: colors.primaryLight || '#ecfdf5' }]}>
              <Text variant="body" style={{ lineHeight: 22 }}>
                {scanData.result.medications.length > 0
                  ? `I found ${scanData.result.medications.length} medication${scanData.result.medications.length > 1 ? 's' : ''} on this prescription. Here's everything in a readable format:`
                  : "I've read your prescription. Here's the text in a clean, readable format:"}
              </Text>
            </View>

            {/* Doctor / Patient / Date — context strip */}
            {(scanData.result.doctorName || scanData.result.patientName || scanData.result.date) && (
              <View style={[styles.contextStrip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {scanData.result.doctorName && (
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="doctor" size={14} color={colors.textTertiary} />
                    <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 6 }}>
                      Dr. {scanData.result.doctorName}
                    </Text>
                  </View>
                )}
                {scanData.result.patientName && (
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="account" size={14} color={colors.textTertiary} />
                    <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 6 }}>
                      {scanData.result.patientName}
                    </Text>
                  </View>
                )}
                {scanData.result.date && (
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="calendar" size={14} color={colors.textTertiary} />
                    <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 6 }}>
                      {scanData.result.date}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Complaints & Diagnosis */}
            {(scanData.result.complaints || scanData.result.diagnosis) && (
              <Card variant="elevated" style={{ marginBottom: s.md, padding: s.lg }}>
                {scanData.result.complaints && (
                  <View style={{ marginBottom: scanData.result.diagnosis ? s.sm : 0 }}>
                    <Text variant="caption" color={colors.textTertiary} style={{ fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      Complaints
                    </Text>
                    <Text variant="body" style={{ marginTop: 4 }}>{scanData.result.complaints}</Text>
                  </View>
                )}
                {scanData.result.diagnosis && (
                  <View>
                    <Text variant="caption" color={colors.textTertiary} style={{ fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      Diagnosis
                    </Text>
                    <Text variant="body" style={{ marginTop: 4 }}>{scanData.result.diagnosis}</Text>
                  </View>
                )}
              </Card>
            )}

            {/* Medications — main highlight */}
            {scanData.result.medications.length > 0 && (
              <Card variant="elevated" style={{ marginBottom: s.md, padding: s.lg }}>
                <Text variant="label" style={{ marginBottom: s.sm }}>Medications</Text>
                {scanData.result.medications.map((med, i) => (
                  <View
                    key={i}
                    style={[
                      styles.medCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                      i > 0 && { marginTop: s.sm },
                    ]}
                  >
                    <Text variant="body" style={{ fontWeight: '600' }}>{i + 1}. {med.name}</Text>
                    <View style={[styles.medDetails, { marginTop: 6 }]}>
                      {med.dosage && (
                        <View style={[styles.medBadge, { backgroundColor: colors.background }]}>
                          <Text variant="caption" color={colors.textSecondary}>{med.dosage}</Text>
                        </View>
                      )}
                      {med.frequency && (
                        <View style={[styles.medBadge, { backgroundColor: colors.background }]}>
                          <Text variant="caption" color={colors.textSecondary}>{med.frequency}</Text>
                        </View>
                      )}
                      {med.duration && (
                        <View style={[styles.medBadge, { backgroundColor: colors.background }]}>
                          <Text variant="caption" color={colors.textSecondary}>{med.duration}</Text>
                        </View>
                      )}
                    </View>
                    {med.notes && (
                      <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 4, fontStyle: 'italic' }}>
                        {med.notes}
                      </Text>
                    )}
                  </View>
                ))}
              </Card>
            )}

            {/* Advice */}
            {scanData.result.advice && (
              <View style={[styles.disclaimer, { backgroundColor: colors.successLight || '#ecfdf5' }]}>
                <MaterialCommunityIcons name="lightbulb-outline" size={16} color={colors.success} />
                <View style={{ flex: 1, marginLeft: 6 }}>
                  <Text variant="caption" color={colors.success} style={{ fontWeight: '600', marginBottom: 2 }}>
                    Advice
                  </Text>
                  <Text variant="caption" color={colors.textSecondary}>
                    {scanData.result.advice}
                  </Text>
                </View>
              </View>
            )}

            {/* Full Transcription — collapsible */}
            {scanData.result.transcription && (
              <TouchableOpacity
                onPress={() => setShowFullTranscription(!showFullTranscription)}
                style={[styles.collapsibleHeader, { borderColor: colors.border }]}
              >
                <MaterialCommunityIcons name="file-document-outline" size={16} color={colors.textTertiary} />
                <Text variant="caption" color={colors.textTertiary} style={{ flex: 1, marginLeft: 6 }}>
                  View full raw transcription
                </Text>
                <MaterialCommunityIcons
                  name={showFullTranscription ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.textTertiary}
                />
              </TouchableOpacity>
            )}
            {showFullTranscription && (
              <Card variant="elevated" style={{ marginBottom: s.md, padding: s.md }}>
                <Text variant="caption" color={colors.textSecondary} style={{ lineHeight: 20 }}>
                  {scanData.result.transcription}
                </Text>
              </Card>
            )}

            {/* Translation */}
            <Card variant="elevated" style={{ marginBottom: s.md, padding: s.lg }}>
              <Text variant="body" style={{ marginBottom: s.sm }}>Need this in another language?</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: s.sm }}>
                <View style={{ flexDirection: 'row', gap: s.xs }}>
                  {LANGUAGES.filter((l) => !scanData.result!.detectedLanguages.includes(l)).map((lang) => (
                    <Chip
                      key={lang}
                      label={lang}
                      size="sm"
                      onPress={() => handleTranslate(lang)}
                      selected={translation?.targetLanguage === lang}
                    />
                  ))}
                </View>
              </ScrollView>
              {translating && (
                <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: s.sm }} />
              )}
              {translation && !translating && (
                <View style={[styles.translationBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text variant="caption" color={colors.info} style={{ fontWeight: '600', marginBottom: 4 }}>
                    Translated to {translation.targetLanguage}
                  </Text>
                  <Text variant="body" style={{ lineHeight: 22 }}>
                    {translation.translatedText}
                  </Text>
                </View>
              )}
            </Card>

            {/* AI Notes */}
            {scanData.result.notes && (
              <View style={[styles.disclaimer, { backgroundColor: colors.warningLight }]}>
                <MaterialCommunityIcons name="information-outline" size={16} color={colors.warning} />
                <Text variant="caption" color={colors.warning} style={{ flex: 1, marginLeft: 6 }}>
                  {scanData.result.notes}
                </Text>
              </View>
            )}

            {/* Engagement CTAs */}
            <View style={[styles.ctaSection, { backgroundColor: colors.surface }]}>
              <Text variant="body" style={{ fontWeight: '500', marginBottom: s.sm }}>
                What would you like to do next?
              </Text>

              <TouchableOpacity
                style={[styles.ctaButton, { borderColor: colors.border }]}
                onPress={() => navigation.navigate('DentalScanChatbot' as any)}
              >
                <MaterialCommunityIcons name="tooth-outline" size={20} color={colors.info} />
                <View style={{ flex: 1, marginLeft: s.sm }}>
                  <Text variant="body" style={{ fontWeight: '500' }}>Try AI Dental Scan</Text>
                  <Text variant="caption" color={colors.textTertiary}>
                    Get a free dental health analysis in 30 seconds
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textTertiary} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.ctaButton, { borderColor: colors.border }]}
                onPress={reset}
              >
                <MaterialCommunityIcons name="camera-retake" size={20} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: s.sm }}>
                  <Text variant="body" style={{ fontWeight: '500' }}>Scan another prescription</Text>
                  <Text variant="caption" color={colors.textTertiary}>
                    Read a different prescription image
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textTertiary} />
              </TouchableOpacity>
            </View>

            {/* Disclaimer */}
            <Text variant="caption" color={colors.textTertiary} style={{ textAlign: 'center', marginTop: s.md }}>
              AI-assisted reading — always verify with your pharmacist
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  uploadZone: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  previewSmall: {
    width: 200,
    height: 200,
    borderRadius: 12,
  },
  chatBubble: {
    padding: 14,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    marginBottom: 14,
  },
  contextStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
  },
  medCard: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  medDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  medBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  collapsibleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginBottom: 8,
    borderBottomWidth: 1,
  },
  translationBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  ctaSection: {
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
});
