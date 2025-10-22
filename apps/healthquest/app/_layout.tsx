import { Stack } from 'expo-router';
import { useEffect } from 'react';
import {
  configureNotificationHandler,
  scheduleDailyQuestNotification,
  ensureNotificationPermissions
} from '~/utils/notifications';
import { registerHealthSyncTask } from '~/tasks/background';
import { initializeHealthAdapter, getTodaySnapshotFromAdapter } from '~/stores/healthStore';
import { generateQuestsIfNeeded, evaluateQuestsAgainstSnapshot } from '~/stores/questStore';
import { useUserStore } from '~/stores/userStore';
import { useAvatarStore } from '~/stores/avatarStore';

export default function RootLayout() {
  useEffect(() => {
    configureNotificationHandler();
    const bootstrap = async () => {
      await useUserStore.getState().hydrate();
      await useAvatarStore.getState().hydrate();
      await initializeHealthAdapter();
      const snapshot = await getTodaySnapshotFromAdapter();
      await generateQuestsIfNeeded(snapshot.dateISO);
      await evaluateQuestsAgainstSnapshot(snapshot);
      await ensureNotificationPermissions();
      await scheduleDailyQuestNotification();
      await registerHealthSyncTask();
    };
    bootstrap().catch((error) => console.warn('Bootstrap error', error));
  }, []);

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(modals)/onboarding" options={{ presentation: 'modal', title: 'Welcome' }} />
      <Stack.Screen name="(modals)/dev" options={{ presentation: 'modal', title: 'Developer' }} />
    </Stack>
  );
}
