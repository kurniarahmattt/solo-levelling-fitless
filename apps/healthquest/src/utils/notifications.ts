import * as Notifications from 'expo-notifications';

let permissionChecked = false;
let notificationsGranted = false;

export const ensureNotificationPermissions = async (): Promise<boolean> => {
  if (permissionChecked && notificationsGranted) {
    return true;
  }
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted || settings.status === 'granted') {
    permissionChecked = true;
    notificationsGranted = true;
    return true;
  }
  const request = await Notifications.requestPermissionsAsync();
  permissionChecked = true;
  notificationsGranted = (request.granted ?? false) || request.status === 'granted';
  return notificationsGranted;
};

export const scheduleDailyQuestNotification = async () => {
  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return;
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Your new quests await',
      body: 'HealthQuest has prepared a fresh set of challenges for you.'
    },
    trigger: {
      hour: 8,
      minute: 0,
      repeats: true
    }
  });
};

export const scheduleQuestNudge = async (questTitle: string) => {
  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return;
  }
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Almost there!',
      body: `You are close to finishing ${questTitle}. Keep it up!`
    },
    trigger: null
  });
};

export const configureNotificationHandler = () => {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false
    })
  });
};
