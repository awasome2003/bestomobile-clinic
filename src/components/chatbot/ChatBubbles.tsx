import React, { useState, useRef, useEffect } from 'react';
import {
  View, StyleSheet, TouchableOpacity, TextInput, Animated, ScrollView, Image,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Button, Spinner, IconContainer, StatusBadge } from '../ui';
import DentalChartMobile from '../DentalChartMobile';
import HealthScoreCard from '../dental/HealthScoreCard';
import { DentalChatbotIcon } from '../icons/DentalChatbotIcon';
import {
  ChatMessage, OBS_TYPE_LABELS, CONFIDENCE_CONFIG,
  AVAILABLE_CITIES, DENTAL_SPECIALIZATIONS,
} from './types';

// ── Bot Avatar ──
export function BotAvatar({ colors }: { colors: any }) {
  return (
    <View style={styles.botAvatar}>
      <DentalChatbotIcon size={28} bgColor={colors.primary} />
    </View>
  );
}

// ── Bot Text ──
export function BotTextBubble({ message, colors, s, r }: { message: ChatMessage; colors: any; s: any; r: any }) {
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubble, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <Text variant="body" color={colors.textPrimary}>{message.text}</Text>
      </View>
    </View>
  );
}

// ── User Reply ──
export function UserReplyBubble({ message, colors, s, r }: { message: ChatMessage; colors: any; s: any; r: any }) {
  return (
    <View style={[styles.userRow, { marginBottom: s.sm }]}>
      <View style={[styles.userBubble, { backgroundColor: colors.primary, borderRadius: r.lg }]}>
        <Text variant="body" color={colors.textInverse}>{message.userText}</Text>
      </View>
    </View>
  );
}

// ── Typing Indicator ──
export function TypingIndicatorBubble({ colors, s }: { colors: any; s: any }) {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animate = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: -6, duration: 300, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 300, useNativeDriver: true }),
        ]),
      );
    const a1 = animate(dot1, 0);
    const a2 = animate(dot2, 150);
    const a3 = animate(dot3, 300);
    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, [dot1, dot2, dot3]);

  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubble, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: 16 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2 }}>
          {[dot1, dot2, dot3].map((dot, i) => (
            <Animated.View
              key={i}
              style={{
                width: 8, height: 8, borderRadius: 4,
                backgroundColor: colors.textDisabled,
                transform: [{ translateY: dot }],
              }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

// ── Welcome Card ──
export function WelcomeCardBubble({ colors, s, r }: { colors: any; s: any; r: any }) {
  const features = [
    { icon: 'camera-outline', label: 'AI Dental Scan', desc: 'Get instant AI-powered dental analysis' },
    { icon: 'stethoscope', label: 'Find Specialists', desc: 'Discover verified dentists near you' },
    { icon: 'file-document-outline', label: 'Free Report', desc: 'Receive a detailed PDF report by email' },
  ];

  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <View style={[styles.headerRow, { marginBottom: s.md }]}>
          <DentalChatbotIcon size={36} bgColor={colors.primary} />
          <Text variant="label" color={colors.textPrimary} style={{ marginLeft: s.sm, fontSize: 15 }}>
            Welcome to BestoClinic!
          </Text>
        </View>
        {features.map((f, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: i < features.length - 1 ? s.sm : s.md }}>
            <View style={{
              width: 28, height: 28, borderRadius: 8,
              backgroundColor: colors.primaryLight,
              alignItems: 'center', justifyContent: 'center', marginRight: s.sm, marginTop: 1,
            }}>
              <MaterialCommunityIcons name={f.icon} size={15} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="label" color={colors.textPrimary} style={{ fontSize: 12, marginBottom: 1 }}>{f.label}</Text>
              <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 11 }}>{f.desc}</Text>
            </View>
          </View>
        ))}
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          borderTopWidth: 1, borderTopColor: colors.cardBorder, paddingTop: s.sm,
        }}>
          <MaterialCommunityIcons name="shield-check-outline" size={13} color={colors.textDisabled} />
          <Text variant="caption" color={colors.textDisabled} style={{ marginLeft: 4, fontSize: 10 }}>
            Your data is encrypted and private
          </Text>
        </View>
      </View>
    </View>
  );
}

// ── Location Permission Card ──
export function LocationPermissionBubble({ onAllow, onChooseCity, colors, s, r }: {
  onAllow: () => void; onChooseCity: () => void; colors: any; s: any; r: any;
}) {
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <View style={[styles.headerRow, { marginBottom: s.sm }]}>
          <View style={{
            width: 32, height: 32, borderRadius: 10,
            backgroundColor: colors.infoLight,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <MaterialCommunityIcons name="map-marker" size={18} color={colors.info} />
          </View>
          <Text variant="label" color={colors.textPrimary} style={{ marginLeft: s.sm, fontSize: 14 }}>
            Find Nearby Clinics
          </Text>
        </View>
        <Text variant="bodySmall" color={colors.textSecondary} style={{ marginBottom: s.md }}>
          Allow location access to find dental clinics and specialists nearest to you.
        </Text>
        <TouchableOpacity
          onPress={onAllow}
          activeOpacity={0.8}
          style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
            backgroundColor: colors.primary, borderRadius: r.md,
            paddingVertical: 12, marginBottom: s.sm,
          }}
        >
          <MaterialCommunityIcons name="navigation-variant" size={15} color="#fff" />
          <Text variant="label" color="#fff" style={{ marginLeft: 6, fontSize: 13 }}>Use My Location</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onChooseCity}
          activeOpacity={0.7}
          style={{ alignItems: 'center', paddingVertical: 8 }}
        >
          <Text variant="bodySmall" color={colors.textTertiary} style={{ fontWeight: '500' }}>
            Choose City Instead
          </Text>
        </TouchableOpacity>
        <View style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
          marginTop: s.sm,
        }}>
          <MaterialCommunityIcons name="shield-check-outline" size={11} color={colors.textDisabled} />
          <Text variant="caption" color={colors.textDisabled} style={{ marginLeft: 3, fontSize: 10 }}>
            Location is only used for this search and never stored
          </Text>
        </View>
      </View>
    </View>
  );
}

// ── Location Confirmed ──
export function LocationConfirmedBubble({ message, colors, s, r }: { message: ChatMessage; colors: any; s: any; r: any }) {
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.primaryLight, borderColor: colors.primary + '30',
        borderWidth: 1, borderRadius: r.lg, borderBottomLeftRadius: 4,
        paddingHorizontal: 14, paddingVertical: 10,
      }}>
        <MaterialCommunityIcons name="map-marker" size={16} color={colors.primary} />
        <Text variant="label" color={colors.primary} style={{ marginLeft: 6, fontSize: 13 }}>
          Found you near {message.city}
        </Text>
      </View>
    </View>
  );
}

// ── Consent Card ──
export function ConsentCardBubble({ message, onAction, colors, s, r, disabled }: {
  message: ChatMessage; onAction: (a: 'accept' | 'decline') => void; colors: any; s: any; r: any; disabled: boolean;
}) {
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <View style={[styles.headerRow, { marginBottom: s.sm }]}>
          <IconContainer icon="shield-check" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
          <Text variant="label" color={colors.textPrimary} style={{ marginLeft: s.sm }}>Consent Required</Text>
        </View>
        <Text variant="bodySmall" color={colors.textSecondary} style={{ marginBottom: s.md }}>{message.text}</Text>
        {message.consentActions?.map(a => (
          <Button
            key={a.action}
            title={a.label}
            variant={a.action === 'accept' ? 'primary' : 'outline'}
            size="sm"
            onPress={() => onAction(a.action)}
            disabled={disabled}
            fullWidth
            style={{ marginBottom: s.xs }}
          />
        ))}
      </View>
    </View>
  );
}

// ── Upload Status ──
export function UploadStatusBubble({ message, colors, s, r }: { message: ChatMessage; colors: any; s: any; r: any }) {
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubble, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <View style={styles.statusRow}>
          {message.done ? (
            <MaterialCommunityIcons name="check-circle" size={16} color={colors.success} />
          ) : (
            <Spinner size="small" />
          )}
          <Text
            variant="bodySmall"
            color={message.done ? colors.success : colors.textSecondary}
            style={{ marginLeft: s.xs }}
          >
            {message.text}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ── Lead Form ──
export function LeadFormBubble({ onSubmit, disabled, colors, s, r }: {
  onSubmit: (name: string, email: string, phone: string) => void; disabled: boolean; colors: any; s: any; r: any;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState(1); // 1=email, 2=name, 3=phone
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 200);
  }, [step]);

  const STEPS = [
    { key: 'email', placeholder: 'Email Address', hint: "We'll send your detailed report here", keyboard: 'email-address' as const, autoCapitalize: 'none' as const, returnKey: 'next' as const, value: email, setter: setEmail, validate: () => !email.trim() || !email.includes('@') ? 'Please enter a valid email' : '' },
    { key: 'name', placeholder: 'Full Name', hint: 'So we can personalize your report', keyboard: 'default' as const, autoCapitalize: 'words' as const, returnKey: 'next' as const, value: name, setter: setName, validate: () => name.trim().length < 2 ? 'Name is required' : '' },
    { key: 'phone', placeholder: 'Phone Number (optional)', hint: 'For appointment booking assistance', keyboard: 'phone-pad' as const, autoCapitalize: 'none' as const, returnKey: 'done' as const, value: phone, setter: setPhone, validate: () => '' },
  ];

  const current = STEPS[step - 1];

  const handleNext = () => {
    const err = current.validate();
    if (err) { setError(err); return; }
    setError('');
    if (step < 3) { setStep(step + 1); return; }
    onSubmit(name.trim(), email.trim(), phone.trim());
  };

  const handleSkip = () => {
    if (step === 3) { onSubmit(name.trim(), email.trim(), ''); return; }
    setStep(step + 1);
  };

  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <View style={[styles.headerRow, { marginBottom: s.xs }]}>
          <Text variant="label" color={colors.textPrimary} style={{ flex: 1 }}>Almost there!</Text>
          <Text variant="caption" color={colors.textTertiary}>{step} of 3</Text>
        </View>
        <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: s.sm }}>
          {current.hint}
        </Text>
        <TextInput
          ref={inputRef}
          style={[styles.input, { borderColor: colors.cardBorder, color: colors.textPrimary, backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}
          placeholder={current.placeholder}
          placeholderTextColor={colors.textDisabled}
          value={current.value}
          onChangeText={(v) => { current.setter(v); setError(''); }}
          keyboardType={current.keyboard}
          autoCapitalize={current.autoCapitalize}
          returnKeyType={current.returnKey}
          onSubmitEditing={handleNext}
          editable={!disabled}
        />
        {error ? <Text variant="caption" color={colors.error} style={{ marginBottom: s.xs }}>{error}</Text> : null}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {step === 3 && (
            <View style={{ flex: 1 }}>
              <Button title="Skip" variant="outline" size="sm" onPress={handleSkip} disabled={disabled} fullWidth />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Button title={step < 3 ? 'Continue' : 'Get My Results'} variant="primary" size="sm" onPress={handleNext} disabled={disabled} fullWidth />
          </View>
        </View>
        {/* Step dots */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: s.sm }}>
          {[1, 2, 3].map(n => (
            <View key={n} style={{
              width: n === step ? 16 : 6, height: 6, borderRadius: 3,
              backgroundColor: n <= step ? colors.primary : colors.border,
            }} />
          ))}
        </View>
      </View>
    </View>
  );
}

// ── Analyzing ──
export function AnalyzingBubble({ message, colors, s }: { message: ChatMessage; colors: any; s: any }) {
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubble, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: 16 }]}>
        <View style={styles.statusRow}>
          <Spinner size="small" />
          <Text variant="bodySmall" color={colors.textSecondary} style={{ marginLeft: s.sm }}>
            {message.text}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ── Result Summary ──
export function ResultSummaryBubble({ message, colors, s, r }: { message: ChatMessage; colors: any; s: any; r: any }) {
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <View style={[styles.headerRow, { marginBottom: s.sm }]}>
          <IconContainer icon="brain" color={colors.info} bgColor={colors.infoLight} size="sm" />
          <Text variant="label" color={colors.textPrimary} style={{ marginLeft: s.sm }}>AI Summary</Text>
        </View>
        <Text variant="body" color={colors.textSecondary}>{message.text}</Text>
      </View>
    </View>
  );
}

// ── Observation (expand/collapse) ──
export function ObservationBubble({ message, colors, s, r }: { message: ChatMessage; colors: any; s: any; r: any }) {
  const obs = message.observation;
  // Hooks must run before any early return, or React sees a different hook
  // count when a list slot swaps between an observation and a non-observation
  // message and throws "rendered fewer hooks than expected".
  const [expanded, setExpanded] = useState(obs?.confidence === 'high');
  if (!obs) return null;

  const conf = CONFIDENCE_CONFIG[obs.confidence] || CONFIDENCE_CONFIG.low;
  const confColorMap: Record<string, string> = { warning: colors.warning, info: colors.info, error: colors.error };

  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <TouchableOpacity
          onPress={() => setExpanded(v => !v)}
          activeOpacity={0.7}
          style={styles.obsHeader}
        >
          <MaterialCommunityIcons name={conf.icon} size={18} color={confColorMap[conf.color] || colors.info} />
          <Text variant="label" color={colors.textPrimary} style={{ marginLeft: s.xs, flex: 1 }}>
            {OBS_TYPE_LABELS[obs.type] || obs.type}
          </Text>
          <StatusBadge status={obs.confidence} colorKey={conf.color} />
          <MaterialCommunityIcons
            name={expanded ? 'chevron-down' : 'chevron-right'}
            size={18}
            color={colors.textTertiary}
            style={{ marginLeft: 4 }}
          />
        </TouchableOpacity>
        {obs.area ? (
          <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
            Area: {obs.area}
          </Text>
        ) : null}
        {expanded && (
          <View style={{ marginTop: s.xs, paddingTop: s.xs, borderTopWidth: 1, borderTopColor: colors.border }}>
            {obs.toothNumbers && obs.toothNumbers.length > 0 ? (
              <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 2 }}>
                Teeth: {obs.toothNumbers.join(', ')}
              </Text>
            ) : null}
            {obs.description ? (
              <Text variant="bodySmall" color={colors.textSecondary}>
                {obs.description}
              </Text>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
}

// ── City Picker ──
export function CityPickerBubble({ onCitySelect, colors, s, r }: {
  onCitySelect: (city: string) => void; colors: any; s: any; r: any;
}) {
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <View style={[styles.headerRow, { marginBottom: s.sm }]}>
          <IconContainer icon="map-marker" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
          <Text variant="label" color={colors.textPrimary} style={{ marginLeft: s.sm }}>Select Your City</Text>
        </View>
        <View style={styles.specChips}>
          {AVAILABLE_CITIES.map(city => (
            <TouchableOpacity key={city} onPress={() => onCitySelect(city)} activeOpacity={0.7}
              style={[styles.specChip, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
              <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.primary} />
              <Text variant="caption" color={colors.primary} style={{ marginLeft: 4 }}>{city}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

// ── Specializations ──
export function SpecializationsBubble({ message, onSpecTap, colors, s, r }: {
  message: ChatMessage; onSpecTap: (spec: string) => void; colors: any; s: any; r: any;
}) {
  if (!message.specializations?.length) return null;

  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <Text variant="label" color={colors.textPrimary} style={{ marginBottom: s.xs }}>
          {message.source === 'discovery' ? 'Dental Specializations' : 'Recommended Specialists'}
        </Text>
        <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: s.sm }}>
          {message.source === 'discovery' ? 'Select a specialization to find nearby doctors' : 'Tap to find nearby doctors'}
        </Text>
        <View style={styles.specChips}>
          {message.specializations.map(spec => (
            <TouchableOpacity key={spec} onPress={() => onSpecTap(spec)} activeOpacity={0.7}
              style={[styles.specChip, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
              <MaterialCommunityIcons name="doctor" size={14} color={colors.primary} />
              <Text variant="caption" color={colors.primary} style={{ marginLeft: 4 }}>{spec}</Text>
              <MaterialCommunityIcons name="chevron-right" size={12} color={colors.primary} style={{ marginLeft: 2 }} />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

// ── Doctor Cards ──
export function DoctorCardsBubble({ message, colors, s, r }: { message: ChatMessage; colors: any; s: any; r: any }) {
  if (!message.doctors?.length) return null;
  const clinic = message.clinicInfo;

  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        {clinic && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: s.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <IconContainer icon="map-marker" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
              <View style={{ marginLeft: s.xs, flex: 1 }}>
                <Text variant="label" color={colors.textPrimary} numberOfLines={1}>{clinic.clinicName}</Text>
                {clinic.clinicCity ? <Text variant="caption" color={colors.textTertiary}>{clinic.clinicCity}</Text> : null}
              </View>
            </View>
            {clinic.distanceKm != null && (
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.infoLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 }}>
                <MaterialCommunityIcons name="navigation-variant-outline" size={10} color={colors.info} />
                <Text variant="caption" color={colors.info} style={{ marginLeft: 3, fontWeight: '600' }}>{clinic.distanceKm} km</Text>
              </View>
            )}
          </View>
        )}
        {message.doctors.map((doc: any) => (
          <View key={doc._id} style={[styles.doctorCard, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <View style={[styles.docAvatar, { backgroundColor: colors.primaryLight }]}>
                <Text variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                  {(doc.name || '').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text variant="label" numberOfLines={1}>{doc.name}</Text>
                {doc.specializations?.length > 0 && (
                  <Text variant="caption" color={colors.textTertiary} numberOfLines={1}>{doc.specializations.join(', ')}</Text>
                )}
              </View>
              {doc.averageRating > 0 && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons name="star" size={12} color="#f59e0b" />
                  <Text variant="caption" style={{ marginLeft: 2 }}>{doc.averageRating}</Text>
                </View>
              )}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {doc.experienceYears > 0 && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons name="clock-outline" size={10} color={colors.textTertiary} />
                  <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 2 }}>{doc.experienceYears}y exp</Text>
                </View>
              )}
              {doc.acceptingNewPatients && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons name="account-check-outline" size={10} color={colors.success} />
                  <Text variant="caption" color={colors.success} style={{ marginLeft: 2 }}>Accepting</Text>
                </View>
              )}
              {doc.consultationFee > 0 && (
                <Text variant="caption" color={colors.textTertiary}>{'\u20B9'}{doc.consultationFee}</Text>
              )}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// ── No Doctors (with recovery actions) ──
export function NoDoctorsBubble({ message, onAction, colors, s, r }: {
  message: ChatMessage; onAction?: (action: string) => void; colors: any; s: any; r: any;
}) {
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <View style={{ alignItems: 'center', paddingVertical: s.sm, marginBottom: s.sm }}>
          <View style={{
            width: 44, height: 44, borderRadius: 22,
            backgroundColor: colors.backgroundSecondary,
            alignItems: 'center', justifyContent: 'center', marginBottom: s.sm,
          }}>
            <MaterialCommunityIcons name="map-marker-off-outline" size={22} color={colors.textDisabled} />
          </View>
          <Text variant="label" color={colors.textPrimary} style={{ textAlign: 'center', marginBottom: 4 }}>
            No {message.specLabel} specialists found nearby
          </Text>
        </View>
        <Button
          title="Try Different Specialization"
          variant="primary"
          size="sm"
          onPress={() => onAction?.('find_doctors')}
          fullWidth
          style={{ marginBottom: s.xs }}
        />
        <Button
          title="Search in Another City"
          variant="outline"
          size="sm"
          onPress={() => onAction?.('try_another_city')}
          fullWidth
          style={{ marginBottom: s.xs }}
        />
        <TouchableOpacity
          onPress={() => onAction?.('send_report')}
          activeOpacity={0.7}
          style={{ alignItems: 'center', paddingVertical: s.xs }}
        >
          <Text variant="caption" color={colors.textTertiary}>Get Report by Email Instead</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Disclaimer ──
export function DisclaimerBubble({ message, colors, s, r }: { message: ChatMessage; colors: any; s: any; r: any }) {
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubble, { backgroundColor: colors.backgroundTertiary, borderColor: colors.border, borderRadius: r.lg }]}>
        <View style={styles.statusRow}>
          <MaterialCommunityIcons name="information-outline" size={14} color={colors.textTertiary} />
          <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: s.xs, flex: 1 }}>
            {message.text}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ── Photo History ──
export function PhotoHistoryBubble({ message, colors, s, r }: { message: ChatMessage; colors: any; s: any; r: any }) {
  if (!message.photos?.length) return null;
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        <View style={[styles.headerRow, { marginBottom: s.sm }]}>
          <IconContainer icon="camera" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
          <Text variant="label" color={colors.textPrimary} style={{ marginLeft: s.sm }}>Captured Photos</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -4 }}>
          {message.photos.map((p, i) => (
            <View key={i} style={{ marginHorizontal: 4, borderRadius: r.md, overflow: 'hidden' }}>
              <Image
                source={{ uri: `data:image/jpeg;base64,${p.base64}` }}
                style={{ width: 80, height: 60, borderRadius: r.md }}
                resizeMode="cover"
              />
              <View style={{
                position: 'absolute', bottom: 2, left: 2,
                backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 4,
                paddingHorizontal: 4, paddingVertical: 1,
              }}>
                <Text style={{ color: '#fff', fontSize: 8, textTransform: 'capitalize' }}>{p.angle}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

// ── Health Score (Hero) ──
export function HealthScoreBubble({ message, colors, s, r }: { message: ChatMessage; colors: any; s: any; r: any }) {
  return (
    <View style={{ marginBottom: s.md, marginHorizontal: s.sm }}>
      <View style={{
        backgroundColor: colors.surface, borderRadius: r.xl, padding: s.md,
        borderWidth: 1, borderColor: colors.cardBorder,
      }}>
        <HealthScoreCard healthScore={message.healthScore} isHero />
      </View>
    </View>
  );
}

// ── Dental Chart (Full-Width) ──
export function DentalChartBubble({ message, colors, s, r }: { message: ChatMessage; colors: any; s: any; r: any }) {
  return (
    <View style={{ marginBottom: s.md, marginHorizontal: s.sm }}>
      <View style={{
        backgroundColor: colors.surface, borderRadius: r.xl, padding: s.sm,
        borderWidth: 1, borderColor: colors.cardBorder,
      }}>
        <DentalChartMobile observations={message.observations} />
      </View>
    </View>
  );
}

// ── Action Buttons ──
export function ActionBubble({ message, onAction, colors, s, r }: {
  message: ChatMessage; onAction: (action: string) => void; colors: any; s: any; r: any;
}) {
  return (
    <View style={[styles.bubbleRow, { marginBottom: s.sm }]}>
      <BotAvatar colors={colors} />
      <View style={[styles.botBubbleWide, { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderRadius: r.lg }]}>
        {message.text ? (
          <Text variant="body" color={colors.textSecondary} style={{ marginBottom: s.sm }}>{message.text}</Text>
        ) : null}
        {message.actions?.map(a => (
          <Button
            key={a.action}
            title={a.label}
            variant={a.variant === 'outline' ? 'outline' : 'primary'}
            size="sm"
            onPress={() => onAction(a.action)}
            fullWidth
            style={{ marginBottom: s.xs }}
          />
        ))}
      </View>
    </View>
  );
}

// ── Styles ──
export const styles = StyleSheet.create({
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingRight: 40,
  },
  userRow: {
    alignItems: 'flex-end',
    paddingLeft: 40,
  },
  botAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginTop: 2,
  },
  botBubble: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderBottomLeftRadius: 4,
    maxWidth: '85%',
  },
  botBubbleWide: {
    flex: 1,
    padding: 14,
    borderWidth: 1,
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    padding: 12,
    borderBottomRightRadius: 4,
    maxWidth: '80%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  obsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 10,
  },
  specChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  specChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  doctorCard: {
    padding: 10,
    marginBottom: 6,
  },
  docAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
