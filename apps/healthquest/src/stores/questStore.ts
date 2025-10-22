import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { Quest, QuestStatus, HealthSnapshot } from '~/game/types';
import { getQuestsByDate, insertQuests, updateQuestStatus } from '~/db/repositories/questRepository';
import { getRecentSnapshots, upsertHealthSnapshot } from '~/db/repositories/healthRepository';
import { RuleBasedQuestGenerator } from '~/game/RuleBasedQuestGenerator';
import { toDateKey } from '~/utils/date';
import { useUserStore } from './userStore';
import { useHealthStore } from './healthStore';
import { logTransaction } from '~/db/repositories/transactionRepository';

interface QuestState {
  quests: Quest[];
  loading: boolean;
  selectedDate: string;
  setQuests: (quests: Quest[]) => void;
  loadForDate: (dateISO: string) => Promise<void>;
}

const ruleGenerator = new RuleBasedQuestGenerator();

export const useQuestStore = create<QuestState>()(
  immer((set) => ({
    quests: [],
    loading: false,
    selectedDate: toDateKey(),
    setQuests: (quests: Quest[]) => {
      set((state) => {
        state.quests = quests;
        if (quests.length > 0) {
          state.selectedDate = quests[0].dateISO;
        }
      });
    },
    loadForDate: async (dateISO: string) => {
      set((state) => {
        state.loading = true;
        state.selectedDate = dateISO;
      });
      const quests = await getQuestsByDate(dateISO);
      set((state) => {
        state.quests = quests;
        state.loading = false;
      });
    }
  }))
);

export const generateQuestsIfNeeded = async (dateISO: string) => {
  const existing = await getQuestsByDate(dateISO);
  if (existing.length > 0) {
    useQuestStore.getState().setQuests(existing);
    return existing;
  }
  const snapshots = await getRecentSnapshots(7);
  const currentSnapshot = useHealthStore.getState().snapshot;
  if (currentSnapshot && !snapshots.find((s) => s.dateISO === currentSnapshot.dateISO)) {
    snapshots.push(currentSnapshot);
  }
  if (snapshots.length === 0) {
    snapshots.push({
      dateISO,
      steps: 4000,
      activeMin: 20,
      distanceKm: 3,
      workouts: 0,
      hrZone2Min: 10
    });
  }
  const quests = await ruleGenerator.generateForDate(dateISO, snapshots);
  await insertQuests(quests);
  useQuestStore.getState().setQuests(quests);
  await useUserStore.getState().incrementStreak(dateISO);
  return quests;
};

export const getQuestProgressRatio = (quest: Quest, snapshot: HealthSnapshot): number => {
  if (quest.target <= 0) {
    return 0;
  }
  switch (quest.metric) {
    case 'STEPS':
      return snapshot.steps / quest.target;
    case 'ACTIVE_MIN':
      return snapshot.activeMin / quest.target;
    case 'DISTANCE_KM':
      return snapshot.distanceKm / quest.target;
    case 'WORKOUTS':
      return snapshot.workouts / quest.target;
    case 'HR_ZONE2_MIN':
      return (snapshot.hrZone2Min ?? 0) / quest.target;
    default:
      return 0;
  }
};

const questMeetsTarget = (quest: Quest, snapshot: HealthSnapshot): boolean => {
  return getQuestProgressRatio(quest, snapshot) >= 1;
};

export const evaluateQuestsAgainstSnapshot = async (
  snapshot: HealthSnapshot
): Promise<Quest[]> => {
  await upsertHealthSnapshot(snapshot);
  const state = useQuestStore.getState();
  let quests = state.quests;
  if (!quests.some((quest) => quest.dateISO === snapshot.dateISO)) {
    const persisted = await getQuestsByDate(snapshot.dateISO);
    if (persisted.length > 0) {
      state.setQuests(persisted);
      quests = persisted;
    }
  }
  const completed: Quest[] = [];
  for (const quest of quests) {
    if (quest.status === 'COMPLETED' || quest.status === 'EXPIRED') continue;
    if (questMeetsTarget(quest, snapshot)) {
      const completedAt = new Date().toISOString();
      await updateQuestStatus(quest.id, 'COMPLETED', completedAt);
      useQuestStore.setState((state) => {
        const match = state.quests.find((q) => q.id === quest.id);
        if (match) {
          match.status = 'COMPLETED';
          match.completedAt = completedAt;
        }
      });
      quest.status = 'COMPLETED';
      quest.completedAt = completedAt;
      completed.push({ ...quest, status: 'COMPLETED', completedAt });
      await useUserStore.getState().addExperience(quest.xpReward);
      await useUserStore.getState().addGold(quest.goldReward);
      await logTransaction('QUEST_REWARD', quest.goldReward, { questId: quest.id });
    }
  }
  return completed;
};

export const markQuestStatus = async (questId: string, status: QuestStatus) => {
  const completedAt = status === 'COMPLETED' ? new Date().toISOString() : undefined;
  await updateQuestStatus(questId, status, completedAt);
  useQuestStore.setState((state) => {
    const quest = state.quests.find((q) => q.id === questId);
    if (quest) {
      quest.status = status;
      quest.completedAt = completedAt;
    }
  });
};
