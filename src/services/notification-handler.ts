import notifee, {
  AndroidCategory,
  AndroidImportance,
  AndroidStyle,
  AndroidVisibility,
  EventType,
  type Event as NotifeeEvent,
} from '@notifee/react-native';
import { portalApi } from '../api/portal.api';
import { telemedicineApi } from '../api/telemedicine.api';
import { emergencyApi } from '../api/emergency.api';
import { usePatientStore } from '../store/patient.store';
import { useAuthStore } from '../store/auth.store';
import {
  navigationRef,
  navigateToIncomingCall,
  navigateToSessionChat,
  navigateToVideoCall,
  safeNavigate,
} from '../navigation/navigationRef';

/**
 * Display a local notification with action buttons based on the remote message data type.
 * Called from both foreground and background FCM handlers.
 */
export async function displayLocalNotification(remoteMessage: any): Promise<void> {
  const data = remoteMessage?.data;
  if (!data) return;

  const { type, title, body } = data;

  if (type === 'appointment_reminder') {
    await notifee.displayNotification({
      title: title || 'Appointment Reminder',
      body: body || 'You have an upcoming appointment',
      data,
      android: {
        channelId: 'appointment-reminders',
        smallIcon: 'ic_stat_notification',
        color: '#2E5FA2',
        pressAction: { id: 'default' },
        style: { type: AndroidStyle.BIGTEXT, text: body || '' },
        actions: [
          { title: "Yes, I'll attend", pressAction: { id: 'confirm' } },
          { title: "Can't make it", pressAction: { id: 'decline' } },
        ],
      },
      ios: {
        sound: 'default',
        categoryId: 'appointment_reminder',
      },
    });
  } else if (type === 'care_reminder') {
    await notifee.displayNotification({
      title: title || 'Care Reminder',
      body: body || 'Time for your care task',
      data,
      android: {
        channelId: 'care-reminders',
        smallIcon: 'ic_stat_notification',
        color: '#2E5FA2',
        pressAction: { id: 'default' },
        style: { type: AndroidStyle.BIGTEXT, text: body || '' },
        actions: [
          { title: 'Done', pressAction: { id: 'done' } },
          { title: 'Skip', pressAction: { id: 'skip' } },
        ],
      },
      ios: {
        sound: 'default',
        categoryId: 'care_reminder',
      },
    });
  } else if (type === 'incoming_call') {
    // Full-screen ringing notification
    await notifee.displayNotification({
      title: title || `Incoming call`,
      body: body || `${data.callerName || 'Someone'} is calling`,
      data,
      android: {
        channelId: 'incoming_calls',
        smallIcon: 'ic_stat_notification',
        color: '#E11D48',
        category: AndroidCategory.CALL,
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        ongoing: true,
        autoCancel: false,
        loopSound: true,
        pressAction: { id: 'default', launchActivity: 'default' },
        fullScreenAction: { id: 'default', launchActivity: 'default' },
        actions: [
          { title: 'Accept', pressAction: { id: 'accept', launchActivity: 'default' } },
          { title: 'Decline', pressAction: { id: 'decline' } },
        ],
        timestamp: Date.now(),
        showTimestamp: true,
      },
      ios: {
        sound: 'ringtone.caf',
        critical: true,
        criticalVolume: 1.0,
        categoryId: 'incoming_call',
        interruptionLevel: 'timeSensitive',
      },
    });
  } else if (type === 'emergency_alert') {
    // Doctor-facing — pulse + open emergency screen
    await notifee.displayNotification({
      title: title || 'Emergency request',
      body: body || `${data.patientName || 'A patient'} needs urgent attention`,
      data,
      android: {
        channelId: 'emergency_alerts',
        smallIcon: 'ic_stat_notification',
        color: '#E11D48',
        category: AndroidCategory.ALARM,
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        pressAction: { id: 'default', launchActivity: 'default' },
        actions: [
          { title: 'Accept', pressAction: { id: 'accept', launchActivity: 'default' } },
          { title: 'View', pressAction: { id: 'view', launchActivity: 'default' } },
        ],
        style: { type: AndroidStyle.BIGTEXT, text: body || '' },
      },
      ios: {
        sound: 'ringtone.caf',
        critical: true,
        criticalVolume: 0.9,
        categoryId: 'emergency_alert',
        interruptionLevel: 'timeSensitive',
      },
    });
  } else if (type === 'chat_message') {
    await notifee.displayNotification({
      title: title || data.senderName || 'New message',
      body: body || '',
      data,
      android: {
        channelId: 'chat_messages',
        smallIcon: 'ic_stat_notification',
        color: '#2E5FA2',
        category: AndroidCategory.MESSAGE,
        pressAction: { id: 'default', launchActivity: 'default' },
        actions: [
          {
            title: 'Reply',
            pressAction: { id: 'reply' },
            input: { placeholder: 'Type a reply...' },
          },
          { title: 'Open', pressAction: { id: 'open', launchActivity: 'default' } },
        ],
        style: { type: AndroidStyle.BIGTEXT, text: body || '' },
      },
      ios: {
        sound: 'default',
        categoryId: 'chat_message',
      },
    });
  } else if (type === 'care_summary') {
    // Informational care plan summary — no action buttons, tap opens Care Tasks
    await notifee.displayNotification({
      title: title || 'Your Care Plan',
      body: body || 'Your doctor has prescribed a care plan',
      data,
      android: {
        channelId: 'care-reminders',
        smallIcon: 'ic_stat_notification',
        color: '#2E5FA2',
        pressAction: { id: 'default', launchActivity: 'default' },
        style: { type: AndroidStyle.BIGTEXT, text: body || '' },
      },
      ios: {
        sound: 'default',
        categoryId: 'care_summary',
      },
    });
  } else if (type === 'eod_checklist') {
    // End-of-Day checklist — tap opens in-app checklist screen, no action buttons
    await notifee.displayNotification({
      title: title || 'End-of-Day Care Checklist',
      body: body || 'Review your care tasks for today',
      data,
      android: {
        channelId: 'care-reminders',
        smallIcon: 'ic_stat_notification',
        color: '#2E5FA2',
        pressAction: { id: 'default', launchActivity: 'default' },
        style: { type: AndroidStyle.BIGTEXT, text: body || '' },
      },
      ios: {
        sound: 'default',
        categoryId: 'eod_checklist',
      },
    });
  } else if (type === 'consultation_started') {
    // Patient-facing — doctor has started their consultation
    await notifee.displayNotification({
      title: title || 'Consultation Started',
      body: body || 'Your doctor has started your consultation',
      data,
      android: {
        channelId: 'appointment-reminders',
        smallIcon: 'ic_stat_notification',
        color: '#2E5FA2',
        importance: AndroidImportance.HIGH,
        pressAction: { id: 'default', launchActivity: 'default' },
        actions: [
          { title: 'View', pressAction: { id: 'view', launchActivity: 'default' } },
        ],
        style: { type: AndroidStyle.BIGTEXT, text: body || '' },
      },
      ios: {
        sound: 'default',
        categoryId: 'consultation_started',
        interruptionLevel: 'timeSensitive',
      },
    });
  } else {
    // Generic notification
    await notifee.displayNotification({
      title: title || 'BestoClinic',
      body: body || '',
      data,
      android: {
        channelId: 'general',
        smallIcon: 'ic_stat_notification',
        color: '#2E5FA2',
        pressAction: { id: 'default' },
      },
      ios: {
        sound: 'default',
      },
    });
  }
}

/**
 * Handle notification action button presses and body taps.
 * Called from both foreground and background notifee event handlers.
 */
export async function handleNotificationAction(event: NotifeeEvent): Promise<void> {
  const { type: eventType, detail } = event;

  if (eventType === EventType.DISMISSED) return;

  const data = detail?.notification?.data as Record<string, string> | undefined;
  if (!data) return;

  const actionId = detail?.pressAction?.id;
  const inputText = (detail as any)?.input as string | undefined;

  // In background/killed state, the auth store hasn't loaded tokens from secure storage.
  // Hydrate it so the API client has accessToken + tenantSlug for authenticated requests.
  if (!useAuthStore.getState().isHydrated) {
    try {
      await useAuthStore.getState().hydrate();
    } catch (err) {
      console.error('[Notification] Auth hydration failed:', err);
    }
  }

  // In background/killed state, Zustand store may not have hydrated from MMKV yet.
  // Fall back to the patientId embedded in the FCM data payload.
  const patientId = usePatientStore.getState().activePatientId || data.patientId || null;

  // ── Appointment reminders ──
  if (data.type === 'appointment_reminder') {
    if (actionId === 'confirm' || actionId === 'decline') {
      const status = actionId === 'confirm' ? 'confirmed' : 'declined';
      try {
        if (patientId && data.appointmentId) {
          await portalApi.confirmAttendance(patientId, data.appointmentId, status);
          if (__DEV__) console.log(`[Notification] Appointment ${data.appointmentId} → ${status}`);
        }
      } catch (err) {
        console.error('[Notification] confirmAttendance failed:', err);
      }
    } else if (actionId === 'default') {
      _navigateToAppointmentDetail(data.appointmentId);
    }
    return;
  }

  // ── Care reminders ──
  if (data.type === 'care_reminder') {
    if (actionId === 'done' || actionId === 'skip') {
      try {
        if (patientId && data.taskId && data.reminderId) {
          // FCM action button id is 'skip' but the API enum is 'skipped'
          const status: 'done' | 'skipped' = actionId === 'skip' ? 'skipped' : 'done';
          await portalApi.respondToReminder(patientId, data.taskId, data.reminderId, { status });
          if (__DEV__) console.log(`[Notification] CareReminder ${data.reminderId} → ${status}`);
        }
      } catch (err) {
        console.error('[Notification] respondToReminder failed:', err);
      }
    } else if (actionId === 'default') {
      _navigateToCareTaskDetail(data.taskId);
    }
    return;
  }

  // ── Incoming call ──
  if (data.type === 'incoming_call') {
    if (actionId === 'accept') {
      // Cancel the ringing notification + show incoming call screen with auto-accept
      try { await notifee.cancelDisplayedNotifications(); } catch {}
      navigateToIncomingCall({
        sessionId: data.sessionId,
        callerName: data.callerName,
        callerRole: data.callerRole,
        callerAvatar: data.callerAvatar,
        reason: data.reason,
        type: data.callType || 'scheduled',
        autoAccept: true,
      });
    } else if (actionId === 'decline') {
      try { await notifee.cancelDisplayedNotifications(); } catch {}
      try {
        if (data.sessionId) await telemedicineApi.decline(data.sessionId);
      } catch (err) {
        if (__DEV__) console.error('[Notification] decline call failed:', err);
      }
    } else {
      // Body tap or full-screen launch → show ring screen so user can choose
      navigateToIncomingCall({
        sessionId: data.sessionId,
        callerName: data.callerName,
        callerRole: data.callerRole,
        callerAvatar: data.callerAvatar,
        reason: data.reason,
        type: data.type,
      });
    }
    return;
  }

  // ── Emergency alert (doctor-side) ──
  if (data.type === 'emergency_alert') {
    if (actionId === 'accept') {
      try { await notifee.cancelDisplayedNotifications(); } catch {}
      try {
        if (data.sessionId) {
          const res: any = await emergencyApi.accept(data.sessionId);
          const videoSessionId =
            res?.data?.videoSession || res?.videoSession || res?.data?.session?.videoSession;
          if (videoSessionId) {
            navigateToVideoCall({ sessionId: videoSessionId });
          } else {
            safeNavigate('DoctorEmergency', { sessionId: data.sessionId });
          }
        }
      } catch (err) {
        if (__DEV__) console.error('[Notification] emergency accept failed:', err);
        safeNavigate('DoctorEmergency', { sessionId: data.sessionId });
      }
    } else {
      safeNavigate('DoctorEmergency', { sessionId: data.sessionId });
    }
    return;
  }

  // ── Chat message ──
  if (data.type === 'chat_message') {
    if (actionId === 'reply' && inputText && data.sessionId) {
      try {
        await telemedicineApi.sendMessage(data.sessionId, { content: inputText });
        // Optimistic dismissal
        const notifId = detail?.notification?.id;
        if (notifId) await notifee.cancelNotification(notifId);
      } catch (err) {
        if (__DEV__) console.error('[Notification] chat reply failed:', err);
      }
    } else {
      navigateToSessionChat({ sessionId: data.sessionId, title: data.senderName });
    }
    return;
  }

  // ── Care summary (informational) ──
  if (data.type === 'care_summary') {
    _navigateToCareTaskList();
    return;
  }

  // ── EOD Checklist ──
  if (data.type === 'eod_checklist') {
    _navigateToEodChecklist(data.date, data.tasks);
    return;
  }
}

function _navigateToAppointmentDetail(appointmentId?: string) {
  if (!appointmentId || !navigationRef.isReady()) return;
  try {
    (navigationRef as any).navigate('AppointmentsTab', {
      screen: 'AppointmentDetail',
      params: { appointmentId },
    });
  } catch (err) {
    console.warn('[Notification] Navigation to AppointmentDetail failed:', err);
  }
}

function _navigateToCareTaskDetail(taskId?: string) {
  if (!taskId || !navigationRef.isReady()) return;
  try {
    (navigationRef as any).navigate('HealthTab', {
      screen: 'CareTaskDetail',
      params: { taskId },
    });
  } catch (err) {
    console.warn('[Notification] Navigation to CareTaskDetail failed:', err);
  }
}

function _navigateToCareTaskList() {
  if (!navigationRef.isReady()) return;
  try {
    (navigationRef as any).navigate('HealthTab', {
      screen: 'CareTaskList',
    });
  } catch (err) {
    console.warn('[Notification] Navigation to CareTaskList failed:', err);
  }
}

function _navigateToEodChecklist(date?: string, tasks?: string) {
  if (!navigationRef.isReady()) return;
  try {
    (navigationRef as any).navigate('HealthTab', {
      screen: 'EodChecklist',
      params: {
        date: date || new Date().toISOString().slice(0, 10),
        tasks,
      },
    });
  } catch (err) {
    console.warn('[Notification] Navigation to EodChecklist failed:', err);
  }
}
