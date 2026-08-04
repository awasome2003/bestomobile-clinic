import React, {
  useState, useCallback, useRef, useEffect,
  forwardRef, useImperativeHandle,
} from 'react';
import {
  View, StyleSheet, FlatList, TouchableOpacity, Alert,
  KeyboardAvoidingView, Platform, Modal, StatusBar,
  Animated, Easing,
} from 'react-native';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import { useCameraPermission } from 'react-native-vision-camera';
import RNFS from 'react-native-fs';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import { DentalChatbotIcon } from '../icons/DentalChatbotIcon';
import { guestScanApi } from '../../api/guestScan.api';
import type { GuestScanObservation } from '../../api/guestScan.api';
import publicClient from '../../api/publicClient';
import { qs } from '../../api/helpers';
import { getUserLocation } from '../../utils/geolocation';
import { SafeAreaView } from 'react-native-safe-area-context';
import ImmersiveScannerView from './scanner/ImmersiveScannerView';
import type { CapturedFrame } from './scanner/scannerStateMachine';
import { useVoiceGuidance } from '../../hooks/useVoiceGuidance';
import {
  ChatMessage, ChatPhase, CapturedPreview,
  DENTAL_SPECIALIZATIONS, CITY_COORDS,
  TYPING_DELAY, uid, resetMsgId, findNearestCity,
} from './types';
import {
  BotTextBubble, UserReplyBubble, TypingIndicatorBubble,
  WelcomeCardBubble, LocationPermissionBubble, LocationConfirmedBubble,
  ConsentCardBubble, UploadStatusBubble, LeadFormBubble, AnalyzingBubble,
  ResultSummaryBubble, ObservationBubble, CityPickerBubble,
  SpecializationsBubble, DoctorCardsBubble, NoDoctorsBubble,
  DisclaimerBubble, PhotoHistoryBubble, DentalChartBubble,
  HealthScoreBubble, ActionBubble,
} from './ChatBubbles';

const PHASE_PROGRESS: Record<string, number> = {
  idle: 0, greeting: 0, consent: 15, permission: 20,
  scanning: 35, lead_capture: 55, analyzing: 70,
  results: 90, done: 100, error: 0,
};

const PHASE_STEP_LABEL: Record<string, { num: number; label: string }> = {
  idle: { num: 0, label: '' }, greeting: { num: 1, label: 'Welcome' },
  consent: { num: 1, label: 'Consent' }, permission: { num: 2, label: 'Camera' },
  scanning: { num: 2, label: 'Scanning' }, lead_capture: { num: 3, label: 'Your Info' },
  analyzing: { num: 4, label: 'Analyzing' }, results: { num: 5, label: 'Results' },
  done: { num: 5, label: 'Done' }, error: { num: 0, label: 'Error' },
};

export interface DentalScanWidgetHandle {
  open: () => void;
  close: () => void;
}

interface DentalScanWidgetProps {
  onNavigateToClinic: () => void;
  /** Called after the close animation finishes (e.g. to navigate back in wrapper screens) */
  onClose?: () => void;
}

export const DentalScanWidget = forwardRef<DentalScanWidgetHandle, DentalScanWidgetProps>(
  function DentalScanWidget({ onNavigateToClinic, onClose }, ref) {
    const { colors, spacing: s, radius: r, shadows: sh } = useTheme();
    const { voiceEnabled, toggleVoice, speak: speakVoice, stop: stopVoice } = useVoiceGuidance();

    const [isOpen, setIsOpen] = useState(false);

    // ── Animation values ──
    // FAB morph (expand + dissolve on open, rematerialize on close)
    const fabMorphScale = useRef(new Animated.Value(1)).current;
    const fabMorphOpacity = useRef(new Animated.Value(1)).current;
    // Panel + backdrop
    const backdropOpacity = useRef(new Animated.Value(0)).current;
    const panelTranslateY = useRef(new Animated.Value(500)).current;
    const panelTranslateX = useRef(new Animated.Value(80)).current;
    const panelScale = useRef(new Animated.Value(0.25)).current;
    const panelOpacity = useRef(new Animated.Value(0)).current;
    // Track if FAB visible (separate from isOpen so morph can play before modal mounts)
    const [fabVisible, setFabVisible] = useState(true);

    // ── Open widget — FAB morphs into panel ──
    const openWidget = useCallback(() => {

      // 1. FAB expands + dissolves (gives the "erupting" feel)
      fabMorphScale.setValue(1);
      fabMorphOpacity.setValue(1);
      Animated.parallel([
        Animated.timing(fabMorphScale, {
          toValue: 3, duration: 350,
          easing: Easing.out(Easing.cubic), useNativeDriver: true,
        }),
        Animated.timing(fabMorphOpacity, {
          toValue: 0, duration: 300,
          easing: Easing.out(Easing.cubic), useNativeDriver: true,
        }),
      ]).start();

      // 2. Mount modal + panel emerges from FAB corner
      setFabVisible(false);
      setIsOpen(true);
      backdropOpacity.setValue(0);
      panelTranslateY.setValue(500);
      panelTranslateX.setValue(80);
      panelScale.setValue(0.25);
      panelOpacity.setValue(0);

      // Slight delay so modal mounts before animating
      requestAnimationFrame(() => {
        Animated.parallel([
          // Backdrop blur fades in
          Animated.timing(backdropOpacity, {
            toValue: 1, duration: 400,
            easing: Easing.out(Easing.cubic), useNativeDriver: true,
          }),
          // Panel springs from FAB position to center
          Animated.spring(panelTranslateY, {
            toValue: 0, tension: 55, friction: 12, useNativeDriver: true,
          }),
          Animated.spring(panelTranslateX, {
            toValue: 0, tension: 55, friction: 12, useNativeDriver: true,
          }),
          Animated.spring(panelScale, {
            toValue: 1, tension: 55, friction: 12, useNativeDriver: true,
          }),
          Animated.timing(panelOpacity, {
            toValue: 1, duration: 300,
            easing: Easing.out(Easing.cubic), useNativeDriver: true,
          }),
        ]).start();
      });
    }, [backdropOpacity, panelTranslateY, panelTranslateX, panelScale, panelOpacity, fabMorphScale, fabMorphOpacity]);

    // ── Close widget — panel collapses back to FAB ──
    const closeWidget = useCallback(() => {
      Animated.parallel([
        // Panel shrinks back toward FAB corner
        Animated.timing(panelTranslateY, {
          toValue: 400, duration: 300,
          easing: Easing.in(Easing.cubic), useNativeDriver: true,
        }),
        Animated.timing(panelTranslateX, {
          toValue: 60, duration: 300,
          easing: Easing.in(Easing.cubic), useNativeDriver: true,
        }),
        Animated.timing(panelScale, {
          toValue: 0.3, duration: 300,
          easing: Easing.in(Easing.cubic), useNativeDriver: true,
        }),
        Animated.timing(panelOpacity, {
          toValue: 0, duration: 250,
          easing: Easing.in(Easing.cubic), useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0, duration: 350,
          easing: Easing.out(Easing.cubic), useNativeDriver: true,
        }),
      ]).start(() => {
        setIsOpen(false);
        // If an onClose callback is provided (wrapper screen), navigate away instead of showing FAB
        if (onClose) {
          onClose();
          return;
        }
        // FAB rematerializes (reverse morph)
        fabMorphScale.setValue(2.5);
        fabMorphOpacity.setValue(0);
        setFabVisible(true);
        Animated.parallel([
          Animated.spring(fabMorphScale, {
            toValue: 1, tension: 80, friction: 10, useNativeDriver: true,
          }),
          Animated.timing(fabMorphOpacity, {
            toValue: 1, duration: 250,
            easing: Easing.out(Easing.cubic), useNativeDriver: true,
          }),
        ]).start();
      });
    }, [panelTranslateY, panelTranslateX, panelScale, panelOpacity, backdropOpacity, fabMorphScale, fabMorphOpacity, onClose]);

    useImperativeHandle(ref, () => ({
      open: () => openWidget(),
      close: () => handleClose(),
    }));

    const flatListRef = useRef<FlatList>(null);
    const { hasPermission, requestPermission } = useCameraPermission();

    // ── Chat state ──
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [phase, setPhase] = useState<ChatPhase>('idle');
    const [sessionToken, setSessionToken] = useState<string | null>(null);
    const [capturedPhotos, setCapturedPhotos] = useState(0);
    const [capturedPreviews, setCapturedPreviews] = useState<CapturedPreview[]>([]);
    const [flashOn, setFlashOn] = useState(false);
    const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const locationRef = useRef<{ lat: number; lon: number } | null>(null);
    const detectedCityRef = useRef<string | null>(null);
    const [welcomeKey, setWelcomeKey] = useState(0);

    // ── Helpers ──
    const addMessages = useCallback((...msgs: ChatMessage[]) => {
      setMessages(prev => [...prev, ...msgs]);
    }, []);

    const addBotText = useCallback((text: string, delay = 0) => {
      if (delay > 0) {
        setTimeout(() => addMessages({ id: uid(), type: 'bot_text', text }), delay);
      } else {
        addMessages({ id: uid(), type: 'bot_text', text });
      }
    }, [addMessages]);

    const scrollToEnd = useCallback(() => {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 150);
    }, []);

    useEffect(() => { scrollToEnd(); }, [messages.length, scrollToEnd]);

    // ── Cleanup ──
    useEffect(() => {
      return () => { if (pollRef.current) clearInterval(pollRef.current); };
    }, []);

    // ── Voice coaching for chat phase transitions ──
    useEffect(() => {
      if (!voiceEnabled) return;

      switch (phase) {
        case 'scanning':
          speakVoice('Camera is ready. Follow the guided positions to capture your dental scan.');
          break;
        case 'lead_capture':
          speakVoice('All photos captured. Please fill in your details to continue.');
          break;
        case 'analyzing':
          speakVoice('Our AI is now analyzing your dental images. This may take a moment.');
          break;
        case 'results':
          speakVoice('Your scan results are ready.');
          break;
        case 'error':
          speakVoice('Something went wrong. Please try again.');
          break;
        default:
          break;
      }

      return () => stopVoice();
    }, [phase, voiceEnabled, speakVoice, stopVoice]);

    // ── Close handler with confirmation ──
    const handleClose = useCallback(() => {
      stopVoice();
      if (sessionToken && phase !== 'done') {
        Alert.alert('Leave scan?', 'Your scan progress will be lost.', [
          { text: 'Stay', style: 'cancel' },
          { text: 'Leave', style: 'destructive', onPress: () => {
            if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
            closeWidget();
          }},
        ]);
      } else {
        closeWidget();
      }
    }, [sessionToken, phase, closeWidget, stopVoice]);

    // ── Reset when modal opens ──
    const handleModalShow = useCallback(() => {
      resetMsgId();
      setPhase('greeting');
      setSessionToken(null);
      setCapturedPhotos(0);
      setCapturedPreviews([]);
      setFlashOn(false);
      locationRef.current = null;
      detectedCityRef.current = null;
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
      setWelcomeKey(k => k + 1);
    }, []);

    // ── Start greeting on mount / reset ──
    useEffect(() => {
      if (!isOpen) return;
      let active = true;
      resetMsgId();
      setPhase('greeting');
      setMessages([{ id: uid(), type: 'bot_typing' }]);

      setTimeout(() => {
        if (!active) return;
        setMessages(prev => [
          ...prev.filter(m => m.type !== 'bot_typing'),
          { id: uid(), type: 'bot_welcome_card' },
          { id: uid(), type: 'bot_typing' },
        ]);
      }, TYPING_DELAY);

      setTimeout(() => {
        if (!active) return;
        setMessages(prev => [
          ...prev.filter(m => m.type !== 'bot_typing'),
          { id: uid(), type: 'bot_text', text: 'How can I help you today?' },
          {
            id: uid(), type: 'bot_action',
            actions: [
              { label: 'Start Free Scan', action: 'start_scan', variant: 'primary' },
              { label: 'Find Nearby Doctors', action: 'find_doctors', variant: 'outline' },
            ],
          },
        ]);
        setPhase('consent');
      }, TYPING_DELAY * 2);

      return () => { active = false; };
    }, [welcomeKey, isOpen]);

    // ── Consent handler ──
    const handleConsent = useCallback(async (action: 'accept' | 'decline') => {
      if (action === 'decline') {
        addMessages({ id: uid(), type: 'user_reply', userText: 'No thanks' });
        addBotText('No problem! You can come back anytime. Take care!', 400);
        setPhase('done');
        return;
      }

      addMessages({ id: uid(), type: 'user_reply', userText: 'I consent \u2014 Start Scan' });
      addBotText('Setting up your scan session...', 300);

      try {
        const res = await guestScanApi.initiate();
        setSessionToken(res.data.sessionToken);

        if (!hasPermission) {
          const granted = await requestPermission();
          if (!granted) {
            addMessages({
              id: uid(), type: 'bot_action',
              text: 'Camera permission is needed to scan your teeth.',
              actions: [{ label: 'Grant Permission', action: 'request_permission', variant: 'primary' }],
            });
            setPhase('permission');
            return;
          }
        }

        setPhase('scanning');
        addBotText('Camera ready! Follow the guided positions — your scan will be captured automatically.', 400);
      } catch (err: any) {
        addBotText(`Error: ${err.message || 'Failed to start scan session'}`, 300);
        setPhase('error');
      }
    }, [hasPermission, requestPermission, addMessages, addBotText]);

    // ── Immersive scanner: per-photo upload callback ──
    const handleImmersivePhotoCapture = useCallback(async (base64: string, filePath: string, angle: string) => {
      if (!sessionToken) throw new Error('No session');
      await guestScanApi.uploadImage(sessionToken, { imageData: base64, angle, mimeType: 'image/jpeg' });
      RNFS.unlink(filePath).catch(() => {});
    }, [sessionToken]);

    // ── Immersive scanner: all photos captured — transition to lead capture ──
    const handleAllCaptured = useCallback((captures: CapturedFrame[]) => {
      setCapturedPhotos(captures.length);
      const previews = captures.map(c => ({ angle: c.angle || '', base64: c.base64 || '' }));
      setCapturedPreviews(previews);
      setPhase('lead_capture');
      addMessages({ id: uid(), type: 'bot_photo_history', photos: previews });
      addBotText('All positions captured! Almost there — I need a few details before showing your results.', 300);
      setTimeout(() => {
        addMessages({ id: uid(), type: 'bot_lead_form' });
      }, 500);
    }, [addMessages, addBotText]);

    // ── Lead submit ──
    const handleLeadSubmit = useCallback(async (name: string, email: string, phone: string) => {
      if (!sessionToken) return;

      addMessages({ id: uid(), type: 'user_reply', userText: `${name} \u2022 ${email}` });
      addBotText('Saving your details...', 200);

      try {
        await guestScanApi.submitLead(sessionToken, { name, email, phone });
        setMessages(prev => prev.filter(m => m.type !== 'bot_lead_form'));
        addBotText('Details saved! Starting AI analysis...', 400);
        setTimeout(() => handleAnalyze(), 600);
      } catch (err: any) {
        addBotText(`Error: ${err.message || 'Failed to save details'}`, 300);
        setPhase('error');
      }
    }, [sessionToken, addMessages, addBotText]);

    // ── Trigger analysis ──
    const handleAnalyze = useCallback(async () => {
      if (!sessionToken) return;
      setPhase('analyzing');
      setMessages(prev => prev.filter(m => m.type !== 'bot_analyzing'));
      addMessages({ id: uid(), type: 'bot_analyzing', text: 'Our AI is analyzing your dental images. This usually takes 30\u201360 seconds...' });

      // Clear any existing poll
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }

      try {
        await guestScanApi.triggerAnalysis(sessionToken);

        const startTime = Date.now();
        let consecutiveErrors = 0;
        pollRef.current = setInterval(async () => {
          try {
            if (Date.now() - startTime > 120_000) {
              clearInterval(pollRef.current!);
              pollRef.current = null;
              setMessages(prev => prev.filter(m => m.type !== 'bot_analyzing'));
              addBotText('Analysis is taking longer than expected.', 0);
              addMessages({
                id: uid(), type: 'bot_action',
                actions: [
                  { label: 'Retry Analysis', action: 'retry_analysis', variant: 'primary' },
                  { label: 'Start New Scan', action: 'new_scan', variant: 'outline' },
                ],
              });
              setPhase('error');
              return;
            }

            const statusRes = await guestScanApi.getStatus(sessionToken);
            const data = statusRes.data;
            consecutiveErrors = 0; // Reset on success

            if (data.status === 'completed' && data.result) {
              clearInterval(pollRef.current!);
              pollRef.current = null;
              showResults(data.result);
            } else if (data.status === 'failed') {
              clearInterval(pollRef.current!);
              pollRef.current = null;
              setMessages(prev => prev.filter(m => m.type !== 'bot_analyzing'));
              addBotText('Analysis failed. Please try again.', 0);
              addMessages({
                id: uid(), type: 'bot_action',
                actions: [
                  { label: 'Retry Analysis', action: 'retry_analysis', variant: 'primary' },
                  { label: 'Start New Scan', action: 'new_scan', variant: 'outline' },
                ],
              });
              setPhase('error');
            }
          } catch {
            consecutiveErrors++;
            if (consecutiveErrors >= 5) {
              clearInterval(pollRef.current!);
              pollRef.current = null;
              setMessages(prev => prev.filter(m => m.type !== 'bot_analyzing'));
              addBotText('Connection lost. Please check your internet and try again.', 0);
              addMessages({
                id: uid(), type: 'bot_action',
                actions: [
                  { label: 'Retry Analysis', action: 'retry_analysis', variant: 'primary' },
                  { label: 'Start New Scan', action: 'new_scan', variant: 'outline' },
                ],
              });
              setPhase('error');
            }
          }
        }, 3000);
      } catch (err: any) {
        setMessages(prev => prev.filter(m => m.type !== 'bot_analyzing'));
        addBotText(`Error: ${err.message || 'Failed to start analysis'}`, 300);
        addMessages({
          id: uid(), type: 'bot_action',
          actions: [
            { label: 'Retry Analysis', action: 'retry_analysis', variant: 'primary' },
            { label: 'Start New Scan', action: 'new_scan', variant: 'outline' },
          ],
        });
        setPhase('error');
      }
    }, [sessionToken, addMessages, addBotText]);

    // ── Show results ──
    const showResults = useCallback((result: {
      observations: GuestScanObservation[];
      overallSummary: string;
      recommendedSpecs: string[];
      disclaimer: string;
    }) => {
      setPhase('results');
      setMessages(prev => prev.filter(m => m.type !== 'bot_analyzing'));

      addMessages({ id: uid(), type: 'bot_text', text: 'Analysis complete!' });
      addMessages({ id: uid(), type: 'bot_result_summary', text: result.overallSummary });
      if ((result as any).healthScore?.overall != null) {
        addMessages({ id: uid(), type: 'bot_health_score', healthScore: (result as any).healthScore });
      }
      addMessages({ id: uid(), type: 'bot_dental_chart', observations: result.observations });

      if (result.observations?.length > 0) {
        for (const obs of result.observations) {
          addMessages({ id: uid(), type: 'bot_observation', observation: obs });
        }
      }

      if (result.recommendedSpecs?.length > 0) {
        addMessages({ id: uid(), type: 'bot_specializations', specializations: result.recommendedSpecs });
      }

      addMessages({
        id: uid(), type: 'bot_disclaimer',
        text: result.disclaimer || 'This is a preliminary AI assessment only. Please consult a licensed dentist for professional evaluation.',
      });

      setTimeout(() => {
        addMessages({
          id: uid(), type: 'bot_action',
          text: 'What would you like to do next?',
          actions: [
            { label: 'Send Report to Email', action: 'send_report', variant: 'primary' },
            { label: 'Find a Clinic', action: 'find_clinic', variant: 'outline' },
            { label: 'Start New Scan', action: 'new_scan', variant: 'outline' },
          ],
        });
        setPhase('done');
      }, 800);
    }, [addMessages]);

    // ── Action handler ──
    const handleAction = useCallback((action: string) => {
      switch (action) {
        case 'start_analysis':
          setMessages(prev => prev.filter(m => m.type !== 'bot_action' || !m.actions?.some(a => a.action === 'start_analysis')));
          setPhase('lead_capture');
          addMessages({ id: uid(), type: 'bot_photo_history', photos: capturedPreviews });
          addBotText('Almost there! I need a few details before showing your results.', 300);
          setTimeout(() => {
            addMessages({ id: uid(), type: 'bot_lead_form' });
          }, 500);
          break;
        case 'send_report':
          if (!sessionToken) break;
          addMessages({ id: uid(), type: 'user_reply', userText: 'Send Report to Email' });
          addBotText('Generating your professional report and sending it to your email...', 200);
          guestScanApi.sendReport(sessionToken).then(res => {
            addBotText(`Report sent! Check your inbox at ${res.data.email} for your BestoClinic Dental Scan Report (ID: ${res.data.reportId}).`, 0);
            addMessages({
              id: uid(), type: 'bot_action',
              actions: [
                { label: 'Find a Clinic', action: 'find_clinic', variant: 'primary' },
                { label: 'Start New Scan', action: 'new_scan', variant: 'outline' },
              ],
            });
          }).catch((err: any) => {
            addBotText(`Failed to send report: ${err.message || 'Please try again.'}`, 0);
            addMessages({
              id: uid(), type: 'bot_action',
              actions: [
                { label: 'Retry Send', action: 'send_report', variant: 'primary' },
                { label: 'Start New Scan', action: 'new_scan', variant: 'outline' },
              ],
            });
          });
          break;
        case 'find_clinic':
          closeWidget();
          setTimeout(() => onNavigateToClinic(), 400);
          break;
        case 'start_scan':
          addMessages(
            { id: uid(), type: 'user_reply', userText: 'Start Free Scan' },
            {
              id: uid(), type: 'bot_consent_card',
              text: 'Before we begin, I need your consent to capture and analyze images of your teeth. Your photos are processed securely and are not stored permanently.',
              consentActions: [
                { label: 'I Consent \u2014 Start Scan', action: 'accept' },
                { label: 'No Thanks', action: 'decline' },
              ],
            },
          );
          break;
        case 'find_doctors':
          addMessages(
            { id: uid(), type: 'user_reply', userText: 'Find Nearby Doctors' },
          );
          setTimeout(() => {
            setMessages(prev => [...prev, { id: uid(), type: 'bot_typing' }]);
          }, 100);
          setTimeout(() => {
            setMessages(prev => [
              ...prev.filter(m => m.type !== 'bot_typing'),
              { id: uid(), type: 'bot_location_card' },
            ]);
          }, TYPING_DELAY + 100);
          break;
        case 'retry_analysis':
          // Re-trigger analysis without losing session or photos
          addMessages({ id: uid(), type: 'user_reply', userText: 'Retry Analysis' });
          handleAnalyze();
          break;
        case 'go_back':
          handleClose();
          break;
        case 'new_scan':
          setSessionToken(null);
          setCapturedPhotos(0);
          setCapturedPreviews([]);
          setFlashOn(false);
          locationRef.current = null;
          detectedCityRef.current = null;
          if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
          setWelcomeKey(k => k + 1);
          break;
        case 'request_permission':
          requestPermission().then(granted => {
            if (granted) {
              setPhase('scanning');
              addBotText('Camera ready! Follow the guided positions — your scan will be captured automatically.', 300);
            } else {
              addBotText('Camera permission denied. Please enable it in Settings.', 300);
            }
          });
          break;
      }
    }, [requestPermission, addMessages, addBotText, capturedPreviews, sessionToken, handleClose, closeWidget, onNavigateToClinic, handleAnalyze]);

    // ── City selection handler ──
    const handleCitySelect = useCallback((city: string) => {
      const coords = CITY_COORDS[city];
      if (coords) {
        locationRef.current = coords;
        detectedCityRef.current = city;
      }
      addMessages(
        { id: uid(), type: 'user_reply', userText: city },
        { id: uid(), type: 'bot_location_confirmed', city },
      );
      setTimeout(() => {
        addMessages(
          { id: uid(), type: 'bot_text', text: 'What type of dental specialist are you looking for?' },
          { id: uid(), type: 'bot_specializations', specializations: DENTAL_SPECIALIZATIONS, source: 'discovery' },
        );
      }, 400);
    }, [addMessages]);

    // ── Location permission handler ──
    const handleLocationPermission = useCallback(async (choice: 'allow' | 'city') => {
      if (choice === 'allow') {
        addMessages({ id: uid(), type: 'user_reply', userText: 'Use My Location' });
        setMessages(prev => [...prev, { id: uid(), type: 'bot_typing' }]);
        try {
          const loc = await getUserLocation();
          locationRef.current = loc;
          const cityName = findNearestCity(loc.lat, loc.lon);
          if (cityName) detectedCityRef.current = cityName;
          setMessages(prev => [
            ...prev.filter(m => m.type !== 'bot_typing'),
            { id: uid(), type: 'bot_location_confirmed', city: cityName || 'your area' },
          ]);
          setTimeout(() => {
            addMessages(
              { id: uid(), type: 'bot_text', text: 'What type of dental specialist are you looking for?' },
              { id: uid(), type: 'bot_specializations', specializations: DENTAL_SPECIALIZATIONS, source: 'discovery' },
            );
          }, 400);
        } catch {
          setMessages(prev => [
            ...prev.filter(m => m.type !== 'bot_typing'),
            { id: uid(), type: 'bot_text', text: 'No worries! Select your city instead.' },
            { id: uid(), type: 'bot_city_picker' },
          ]);
        }
      } else {
        addMessages(
          { id: uid(), type: 'user_reply', userText: 'Choose City Instead' },
          { id: uid(), type: 'bot_text', text: 'No problem! Select your city to get started.' },
          { id: uid(), type: 'bot_city_picker' },
        );
      }
    }, [addMessages]);

    // ── Handle specialization tap ──
    const handleSpecTap = useCallback(async (spec: string) => {
      addMessages({ id: uid(), type: 'user_reply', userText: spec });
      const cityName = detectedCityRef.current;
      addBotText(cityName ? `Searching for ${spec} specialists near ${cityName}...` : `Searching for top-rated ${spec} specialists...`, 200);

      const hasScan = !!sessionToken;
      const foundActions = hasScan
        ? [
            { label: 'Send Report to Email', action: 'send_report', variant: 'primary' as const },
            { label: 'Start New Scan', action: 'new_scan', variant: 'outline' as const },
          ]
        : [
            { label: 'Find a Clinic', action: 'find_clinic', variant: 'primary' as const },
            { label: 'Browse Other Specializations', action: 'find_doctors', variant: 'outline' as const },
          ];
      const emptyActions = hasScan
        ? [
            { label: 'Send Report to Email', action: 'send_report', variant: 'primary' as const },
            { label: 'Start New Scan', action: 'new_scan', variant: 'outline' as const },
          ]
        : [
            { label: 'Browse Other Specializations', action: 'find_doctors', variant: 'primary' as const },
            { label: 'Find a Clinic', action: 'find_clinic', variant: 'outline' as const },
          ];

      try {
        const params: Record<string, string | number> = { specialization: spec, limit: 20 };
        if (locationRef.current) {
          params.lat = locationRef.current.lat;
          params.lon = locationRef.current.lon;
        }
        const res: any = await publicClient.get(`/public/featured-doctors${qs(params)}`);
        const clinics: any[] = res.data || [];
        const totalDoctors = clinics.reduce((sum: number, c: any) => sum + (c.doctors?.length || 0), 0);

        setMessages(prev => prev.filter(m => !(m.type === 'bot_text' && m.text?.startsWith('Searching for'))));

        if (totalDoctors > 0) {
          addMessages(
            { id: uid(), type: 'bot_text', text: `Found ${totalDoctors} ${spec} specialist${totalDoctors > 1 ? 's' : ''} at ${clinics.length} clinic${clinics.length > 1 ? 's' : ''} near you:` },
          );
          for (const clinic of clinics) {
            addMessages({ id: uid(), type: 'bot_doctors', doctors: clinic.doctors, specLabel: spec, clinicInfo: clinic });
          }
          addMessages({ id: uid(), type: 'bot_action', actions: foundActions });
        } else {
          addMessages(
            { id: uid(), type: 'bot_no_doctors', specLabel: spec },
            { id: uid(), type: 'bot_action', actions: emptyActions },
          );
        }
      } catch {
        setMessages(prev => prev.filter(m => !(m.type === 'bot_text' && m.text?.startsWith('Searching for'))));
        addBotText(hasScan
          ? 'Could not find doctors at this time. You can still get your report via email.'
          : 'Could not find doctors at this time. Try a different specialization or find a clinic directly.', 0);
        addMessages({ id: uid(), type: 'bot_action', actions: emptyActions });
      }
    }, [addMessages, addBotText, sessionToken]);

    // ── Render message ──
    const renderMessage = useCallback(({ item }: { item: ChatMessage }) => {
      switch (item.type) {
        case 'bot_typing':
          return <TypingIndicatorBubble colors={colors} s={s} />;
        case 'bot_welcome_card':
          return <WelcomeCardBubble colors={colors} s={s} r={r} />;
        case 'bot_location_card':
          return (
            <LocationPermissionBubble
              onAllow={() => handleLocationPermission('allow')}
              onChooseCity={() => handleLocationPermission('city')}
              colors={colors} s={s} r={r}
            />
          );
        case 'bot_location_confirmed':
          return <LocationConfirmedBubble message={item} colors={colors} s={s} r={r} />;
        case 'bot_text':
          return <BotTextBubble message={item} colors={colors} s={s} r={r} />;
        case 'user_reply':
          return <UserReplyBubble message={item} colors={colors} s={s} r={r} />;
        case 'bot_consent_card':
          return <ConsentCardBubble message={item} onAction={handleConsent} colors={colors} s={s} r={r} disabled={phase !== 'consent'} />;
        case 'bot_upload_status':
          return <UploadStatusBubble message={item} colors={colors} s={s} r={r} />;
        case 'bot_lead_form':
          return <LeadFormBubble onSubmit={handleLeadSubmit} disabled={phase !== 'lead_capture'} colors={colors} s={s} r={r} />;
        case 'bot_analyzing':
          return <AnalyzingBubble message={item} colors={colors} s={s} />;
        case 'bot_photo_history':
          return <PhotoHistoryBubble message={item} colors={colors} s={s} r={r} />;
        case 'bot_result_summary':
          return <ResultSummaryBubble message={item} colors={colors} s={s} r={r} />;
        case 'bot_health_score':
          return <HealthScoreBubble message={item} colors={colors} s={s} r={r} />;
        case 'bot_dental_chart':
          return <DentalChartBubble message={item} colors={colors} s={s} r={r} />;
        case 'bot_observation':
          return <ObservationBubble message={item} colors={colors} s={s} r={r} />;
        case 'bot_city_picker':
          return <CityPickerBubble onCitySelect={handleCitySelect} colors={colors} s={s} r={r} />;
        case 'bot_specializations':
          return <SpecializationsBubble message={item} onSpecTap={handleSpecTap} colors={colors} s={s} r={r} />;
        case 'bot_doctors':
          return <DoctorCardsBubble message={item} colors={colors} s={s} r={r} />;
        case 'bot_no_doctors':
          return <NoDoctorsBubble message={item} onAction={handleAction} colors={colors} s={s} r={r} />;
        case 'bot_disclaimer':
          return <DisclaimerBubble message={item} colors={colors} s={s} r={r} />;
        case 'bot_action':
          return <ActionBubble message={item} onAction={handleAction} colors={colors} s={s} r={r} />;
        default:
          return null;
      }
    }, [colors, s, r, phase, handleConsent, handleAction, handleLeadSubmit, handleSpecTap, handleLocationPermission, handleCitySelect]);

    const showScanner = phase === 'scanning';

    return (
      <>
        {/* ── FAB with morph animation ── */}
        {fabVisible && (
          <Animated.View
            style={[
              wStyles.fab,
              {
                opacity: fabMorphOpacity,
                transform: [{ scale: fabMorphScale }],
              },
            ]}
          >
            <TouchableOpacity
              onPress={openWidget}
              activeOpacity={0.8}
              style={[wStyles.fabInner, sh.lg]}
            >
              <DentalChatbotIcon size={56} bgColor={colors.primary} />
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* ── Glassmorphic Chat Overlay ── */}
        <Modal
          visible={isOpen}
          transparent
          animationType="none"
          statusBarTranslucent
          onRequestClose={handleClose}
          onShow={handleModalShow}
        >
          {/* Glassmorphic Blur Backdrop */}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: backdropOpacity }]}>
            <BlurView
              style={StyleSheet.absoluteFill}
              blurType="dark"
              blurAmount={12}
              reducedTransparencyFallbackColor="rgba(0,0,0,0.5)"
            />
            <TouchableOpacity
              style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.15)' }]}
              activeOpacity={1}
              onPress={handleClose}
            />
          </Animated.View>

          {/* Full-Screen Panel */}
          <Animated.View style={[
            wStyles.chatPanel,
            {
              backgroundColor: colors.background,
              opacity: panelOpacity,
              transform: [
                { translateY: panelTranslateY },
                { scale: panelScale },
              ],
            },
          ]}>
            <SafeAreaView style={{ flex: 1 }} edges={['top']}>
              {/* Header */}
              <View style={[wStyles.panelHeader, { borderBottomColor: colors.cardBorder }]}>
                <TouchableOpacity
                  onPress={handleClose}
                  activeOpacity={0.7}
                  style={wStyles.headerCloseBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <MaterialCommunityIcons name="close" size={22} color={colors.textSecondary} />
                </TouchableOpacity>
                <DentalChatbotIcon size={30} bgColor={colors.primary} />
                <Text variant="label" color={colors.textPrimary} style={{ fontSize: 15, flex: 1, marginLeft: 8 }}>
                  AI Dental Scanner
                </Text>
                {(PHASE_STEP_LABEL[phase]?.num ?? 0) > 0 && (
                  <View style={[wStyles.stepPill, { backgroundColor: colors.primaryLight }]}>
                    <Text variant="caption" color={colors.primary} style={{ fontWeight: '600', fontSize: 10 }}>
                      Step {PHASE_STEP_LABEL[phase].num}/5
                    </Text>
                  </View>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 6 }}>
                  <MaterialCommunityIcons name="lock-outline" size={11} color={colors.success} />
                </View>
              </View>

              {/* Progress bar */}
              <View style={{ height: 3, backgroundColor: colors.cardBorder }}>
                <Animated.View style={{
                  height: 3,
                  width: `${PHASE_PROGRESS[phase] ?? 0}%`,
                  backgroundColor: colors.primary,
                  borderTopRightRadius: 2,
                  borderBottomRightRadius: 2,
                }} />
              </View>

              {/* Chat Content */}
              <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              >
              {showScanner && (
                <ImmersiveScannerView
                  sessionToken={sessionToken}
                  onPhotoCapture={handleImmersivePhotoCapture}
                  onAllCaptured={handleAllCaptured}
                  flashOn={flashOn}
                  onToggleFlash={() => setFlashOn(f => !f)}
                  voiceEnabled={voiceEnabled}
                  onToggleVoice={toggleVoice}
                  colors={colors}
                />
              )}

              <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={item => item.id}
                renderItem={renderMessage}
                contentContainerStyle={{ padding: s.sm, paddingBottom: 24 }}
                showsVerticalScrollIndicator={false}
                onContentSizeChange={scrollToEnd}
              />
              </KeyboardAvoidingView>
            </SafeAreaView>
          </Animated.View>
        </Modal>
      </>
    );
  },
);

const CLOSE_BTN_SIZE = 36;

const wStyles = StyleSheet.create({
  /* FAB */
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  /* Panel — full-screen */
  chatPanel: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  stepPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
});
