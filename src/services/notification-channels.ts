import notifee, { AndroidImportance, AndroidVisibility } from '@notifee/react-native';
import { Platform } from 'react-native';

/**
 * Create Android notification channels + iOS notification categories.
 * Must be called at app startup before any notifications are displayed.
 * Safe to call multiple times — channels are created or updated.
 */
export async function setupNotificationChannels(): Promise<void> {
  // ── Appointment reminders ──
  await notifee.createChannel({
    id: 'appointment-reminders',
    name: 'Appointment Reminders',
    description: 'Reminders for upcoming appointments with action buttons',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    sound: 'default',
    vibration: true,
    vibrationPattern: [200, 250, 200, 250],
    lights: true,
    lightColor: '#2E5FA2',
  });

  // ── Care reminders ──
  await notifee.createChannel({
    id: 'care-reminders',
    name: 'Care Reminders',
    description: 'Medication and care task reminders with action buttons',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    sound: 'default',
    vibration: true,
    vibrationPattern: [200, 200, 100, 200],
    lights: true,
    lightColor: '#4CA626',
  });

  // ── Generic ──
  await notifee.createChannel({
    id: 'general',
    name: 'General Notifications',
    description: 'General updates and alerts',
    importance: AndroidImportance.DEFAULT,
    visibility: AndroidVisibility.PUBLIC,
    sound: 'default',
    vibration: true,
  });

  // ── Telemedicine: Incoming calls (full-screen, ringtone) ──
  // MAX importance + custom long-form vibration so the OS surfaces this even on Do-Not-Disturb-aware devices.
  await notifee.createChannel({
    id: 'incoming_calls',
    name: 'Incoming Calls',
    description: 'Live video consultations and emergency call invites',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    // 'ringtone' file lives at android/app/src/main/res/raw/ringtone.mp3
    // Falls back to system default if the asset is missing on the install.
    sound: 'ringtone',
    vibration: true,
    vibrationPattern: [300, 1000, 600, 1000, 600, 1000, 600, 1000],
    lights: true,
    lightColor: '#E11D48',
    bypassDnd: true,
  });

  // ── Emergency alerts (doctor-facing) ──
  await notifee.createChannel({
    id: 'emergency_alerts',
    name: 'Emergency Alerts',
    description: 'Patient emergency requests pending acceptance',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    sound: 'ringtone',
    vibration: true,
    vibrationPattern: [200, 500, 300, 500, 300, 500],
    lights: true,
    lightColor: '#E11D48',
    bypassDnd: true,
  });

  // ── Chat messages (in-session conversation) ──
  await notifee.createChannel({
    id: 'chat_messages',
    name: 'Chat Messages',
    description: 'Messages from your doctor or patient inside an active session',
    importance: AndroidImportance.DEFAULT,
    visibility: AndroidVisibility.PRIVATE,
    sound: 'default',
    vibration: true,
    vibrationPattern: [100, 150],
    lights: true,
    lightColor: '#2E5FA2',
  });

  // ── iOS categories (action buttons) ──
  if (Platform.OS === 'ios') {
    await notifee.setNotificationCategories([
      {
        id: 'appointment_reminder',
        actions: [
          { id: 'confirm', title: "Yes, I'll attend", foreground: true },
          { id: 'decline', title: "Can't make it", destructive: true },
        ],
      },
      {
        id: 'care_reminder',
        actions: [
          { id: 'done', title: 'Done', foreground: true },
          { id: 'skip', title: 'Skip' },
        ],
      },
      {
        id: 'incoming_call',
        actions: [
          { id: 'accept', title: 'Accept', foreground: true },
          { id: 'decline', title: 'Decline', destructive: true },
        ],
      },
      {
        id: 'emergency_alert',
        actions: [
          { id: 'accept', title: 'Accept patient', foreground: true },
          { id: 'view', title: 'View details' },
        ],
      },
      {
        id: 'chat_message',
        actions: [
          {
            id: 'reply',
            title: 'Reply',
            foreground: false,
            input: { buttonText: 'Send', placeholderText: 'Type a reply...' },
          },
          { id: 'open', title: 'Open chat', foreground: true },
        ],
      },
    ]);
  }
}
