import { UserStats } from './types';

export const xpForLevel = (level: number): number => {
  if (level <= 1) return 0;
  let total = 0;
  for (let i = 1; i < level; i += 1) {
    total += Math.round(100 * i * 1.2 / 10) * 10;
  }
  return total;
};

export const thresholdForNextLevel = (level: number): number => {
  return Math.round(100 * level * 1.2 / 10) * 10;
};

export const applyXP = (stats: UserStats, deltaXP: number): UserStats => {
  let { level, xp } = stats;
  let remainingXP = deltaXP;
  let nextThreshold = thresholdForNextLevel(level);
  let newXP = xp + remainingXP;

  while (newXP >= nextThreshold) {
    newXP -= nextThreshold;
    level += 1;
    nextThreshold = thresholdForNextLevel(level);
  }

  return {
    ...stats,
    level,
    xp: newXP
  };
};

export const addGold = (stats: UserStats, amount: number): UserStats => ({
  ...stats,
  gold: Math.max(0, stats.gold + amount)
});
