import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import notifee from '@notifee/react-native';
import App from './src/App';
import { name as appName } from './app.json';
import { displayLocalNotification, handleNotificationAction } from './src/services/notification-handler';

// Register background FCM message handler (must be before AppRegistry)
messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  await displayLocalNotification(remoteMessage);
});

// Register background notifee event handler (action button presses while app is killed/background)
notifee.onBackgroundEvent(async (event) => {
  await handleNotificationAction(event);
});

AppRegistry.registerComponent(appName, () => App);
