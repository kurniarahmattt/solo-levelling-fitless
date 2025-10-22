import { applyXP, thresholdForNextLevel, addGold } from '~/game/leveling';
import { UserStats } from '~/game/types';

describe('leveling', () => {
  const baseStats: UserStats = { level: 1, xp: 0, gold: 0, streakDays: 0 };

  it('increments level when XP exceeds threshold', () => {
    const threshold = thresholdForNextLevel(1);
    const updated = applyXP(baseStats, threshold + 20);
    expect(updated.level).toBeGreaterThan(1);
    expect(updated.xp).toBe(20);
  });

  it('adds gold without going negative', () => {
    const stats = { ...baseStats, gold: 10 };
    const updated = addGold(stats, -20);
    expect(updated.gold).toBe(0);
  });
});
