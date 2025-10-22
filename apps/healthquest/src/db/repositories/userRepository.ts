import { executeSql, executeSqlNonQuery } from '../sqlite';
import { UserStats } from '~/game/types';
import { toDateKey } from '~/utils/date';

const USER_ID = 1;

export interface UserRecord extends UserStats {
  lastActiveDate?: string;
}

export const getUserStats = async (): Promise<UserRecord> => {
  const rows = await executeSql<UserStats & { lastActiveDate?: string }>(
    'SELECT level, xp, gold, streakDays, lastActiveDate FROM users WHERE id = ?',
    [USER_ID]
  );
  if (rows.length === 0) {
    const stats: UserStats = { level: 1, xp: 0, gold: 0, streakDays: 0 };
    const today = toDateKey();
    await executeSqlNonQuery(
      'INSERT INTO users (id, level, xp, gold, streakDays, lastActiveDate) VALUES (?, ?, ?, ?, ?, ?)',
      [USER_ID, stats.level, stats.xp, stats.gold, stats.streakDays, today]
    );
    return { ...stats, lastActiveDate: today };
  }

  return {
    level: rows[0].level,
    xp: rows[0].xp,
    gold: rows[0].gold,
    streakDays: rows[0].streakDays,
    lastActiveDate: rows[0].lastActiveDate ?? undefined
  };
};

export const updateUserStats = async (stats: UserStats, lastActiveDate?: string): Promise<void> => {
  await executeSqlNonQuery(
    'UPDATE users SET level = ?, xp = ?, gold = ?, streakDays = ?, lastActiveDate = ? WHERE id = ?',
    [stats.level, stats.xp, stats.gold, stats.streakDays, lastActiveDate ?? toDateKey(), USER_ID]
  );
};

export const resetUserData = async () => {
  await executeSqlNonQuery('DELETE FROM users');
};
