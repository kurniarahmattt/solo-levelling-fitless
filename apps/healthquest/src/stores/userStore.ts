import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserStats } from '~/game/types';
import { addGold as applyGold, applyXP, thresholdForNextLevel } from '~/game/leveling';
import { daysBetween, toDateKey } from '~/utils/date';
import { getUserStats, updateUserStats, resetUserData, UserRecord } from '~/db/repositories/userRepository';

interface UserState {
  stats: UserStats;
  lastActiveDate?: string;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  addExperience: (amount: number) => Promise<UserStats>;
  addGold: (amount: number) => Promise<UserStats>;
  incrementStreak: (dateISO?: string) => Promise<void>;
  resetProgress: () => Promise<void>;
}

const defaultStats: UserStats = { level: 1, xp: 0, gold: 0, streakDays: 0 };

export const useUserStore = create<UserState>()(
  immer((set, get) => ({
    stats: defaultStats,
    hydrated: false,
    lastActiveDate: undefined,
    hydrate: async () => {
      const record: UserRecord = await getUserStats();
      const { lastActiveDate, level, xp, gold, streakDays } = record;
      const resolvedLastActive = lastActiveDate ?? toDateKey();
      set((state) => {
        state.stats = { level, xp, gold, streakDays };
        state.hydrated = true;
        state.lastActiveDate = resolvedLastActive;
      });
    },
    addExperience: async (amount: number) => {
      const current = get().stats;
      const updated = applyXP(current, amount);
      set((state) => {
        state.stats = updated;
      });
      await updateUserStats(updated, get().lastActiveDate);
      return updated;
    },
    addGold: async (amount: number) => {
      const updated = applyGold(get().stats, amount);
      set((state) => {
        state.stats = updated;
      });
      await updateUserStats(updated, get().lastActiveDate);
      return updated;
    },
    incrementStreak: async (dateISO?: string) => {
      const today = dateISO ?? toDateKey();
      const lastActive = get().lastActiveDate ?? today;
      const difference = daysBetween(lastActive, today);
      set((state) => {
        if (difference === 1) {
          state.stats.streakDays += 1;
        } else if (difference > 1) {
          state.stats.streakDays = 1;
        } else if (difference === 0 && state.stats.streakDays === 0) {
          state.stats.streakDays = 1;
        }
        state.lastActiveDate = today;
      });
      await updateUserStats(get().stats, today);
      if (get().stats.streakDays > 0 && get().stats.streakDays % 7 === 0) {
        await get().addGold(100);
      }
    },
    resetProgress: async () => {
      set((state) => {
        state.stats = defaultStats;
        state.hydrated = false;
        state.lastActiveDate = undefined;
      });
      await resetUserData();
      await AsyncStorage.clear();
    }
  }))
);

export const levelProgress = (stats: UserStats) => {
  const nextThreshold = thresholdForNextLevel(stats.level);
  return {
    current: stats.xp,
    next: nextThreshold,
    ratio: nextThreshold === 0 ? 0 : Math.min(1, stats.xp / nextThreshold)
  };
};
