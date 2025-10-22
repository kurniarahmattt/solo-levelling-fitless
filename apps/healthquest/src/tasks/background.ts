import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import { scheduleQuestNudge } from '~/utils/notifications';
import { useQuestStore, evaluateQuestsAgainstSnapshot, getQuestProgressRatio } from '~/stores/questStore';
import { useHealthStore, getTodaySnapshotFromAdapter } from '~/stores/healthStore';
import { toDateKey } from '~/utils/date';

let nudgeDateKey = toDateKey();
const nudgedQuestIds = new Set<string>();

const resetNudgeCacheIfNeeded = () => {
  const today = toDateKey();
  if (today !== nudgeDateKey) {
    nudgeDateKey = today;
    nudgedQuestIds.clear();
  }
};

export const HEALTH_SYNC_TASK = 'HEALTH_SYNC_TASK';

const defineHealthTask = () => {
  try {
    TaskManager.defineTask(HEALTH_SYNC_TASK, async () => {
      try {
        const snapshot = await getTodaySnapshotFromAdapter();
        useHealthStore.getState().setSnapshot(snapshot);
        await evaluateQuestsAgainstSnapshot(snapshot);
        resetNudgeCacheIfNeeded();
        const quests = useQuestStore.getState().quests;
        quests
          .filter((quest) => quest.status !== 'COMPLETED' && quest.status !== 'EXPIRED')
          .filter((quest) => {
            const ratio = getQuestProgressRatio(quest, snapshot);
            return ratio >= 0.8 && !nudgedQuestIds.has(quest.id);
          })
          .forEach((quest) => {
            nudgedQuestIds.add(quest.id);
            scheduleQuestNudge(quest.title).catch((error) =>
              console.warn('Quest nudge schedule failed', error)
            );
          });
        return BackgroundFetch.BackgroundFetchResult.NewData;
      } catch (error) {
        console.warn('HEALTH_SYNC_TASK error', error);
        return BackgroundFetch.BackgroundFetchResult.Failed;
      }
    });
  } catch (error) {
    console.warn('TaskManager unavailable', error);
  }
};

defineHealthTask();

export const registerHealthSyncTask = async () => {
  const status = await BackgroundFetch.getStatusAsync();
  if (status === BackgroundFetch.BackgroundFetchStatus.Restricted) {
    console.warn('Background fetch restricted');
    return;
  }

  const isRegistered = await TaskManager.isTaskRegisteredAsync(HEALTH_SYNC_TASK);
  if (!isRegistered) {
    await BackgroundFetch.registerTaskAsync(HEALTH_SYNC_TASK, {
      minimumInterval: 60 * 15,
      stopOnTerminate: false,
      startOnBoot: true
    });
  }
};
