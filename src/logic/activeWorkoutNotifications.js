import { Platform } from 'react-native';

export const ACTIVE_WORKOUT_NOTIFICATION_ID = 'gym-app-active-workout';
const ACTIVE_WORKOUT_CHANNEL_ID = 'active-training';

let notificationsModulePromise = null;
let notificationHandlerConfigured = false;

const getNotificationsModule = async () => {
  if (Platform.OS === 'web') return null;
  if (!notificationsModulePromise) {
    notificationsModulePromise = import('expo-notifications').catch(() => null);
  }
  return notificationsModulePromise;
};

const configureNotificationHandler = (Notifications) => {
  if (!Notifications || notificationHandlerConfigured) return;
  notificationHandlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
};

const ensureNotificationPermission = async (Notifications) => {
  if (!Notifications) return false;
  configureNotificationHandler(Notifications);

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ACTIVE_WORKOUT_CHANNEL_ID, {
      name: 'Laufendes Training',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0],
      lightColor: '#92D17B',
      showBadge: false,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current?.status === 'granted') return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested?.status === 'granted';
};

export const showActiveWorkoutNotification = async (activeWorkout = {}) => {
  const Notifications = await getNotificationsModule();
  if (!Notifications || !activeWorkout?.name) return false;

  try {
    const permitted = await ensureNotificationPermission(Notifications);
    if (!permitted) return false;

    await Notifications.dismissNotificationAsync(ACTIVE_WORKOUT_NOTIFICATION_ID).catch(() => {});
    await Notifications.scheduleNotificationAsync({
      identifier: ACTIVE_WORKOUT_NOTIFICATION_ID,
      content: {
        title: 'Training läuft',
        body: `${activeWorkout.name} - tippen zum Fortsetzen.`,
        data: { gymAppAction: 'open-active-training' },
        autoDismiss: false,
        sticky: true,
        color: '#92D17B',
        priority: Notifications.AndroidNotificationPriority.DEFAULT,
      },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
};

export const dismissActiveWorkoutNotification = async () => {
  const Notifications = await getNotificationsModule();
  if (!Notifications) return;
  try {
    await Notifications.dismissNotificationAsync(ACTIVE_WORKOUT_NOTIFICATION_ID);
  } catch {
    // Notification support must never block the training flow.
  }
};
