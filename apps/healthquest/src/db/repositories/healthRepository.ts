import { HealthSnapshot } from '~/game/types';
import { executeSql, executeSqlNonQuery } from '../sqlite';

export const upsertHealthSnapshot = async (snapshot: HealthSnapshot) => {
  await executeSqlNonQuery(
    `INSERT OR REPLACE INTO health_daily (dateISO, steps, activeMin, distanceKm, workouts, hrZone2Min)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      snapshot.dateISO,
      snapshot.steps,
      snapshot.activeMin,
      snapshot.distanceKm,
      snapshot.workouts,
      snapshot.hrZone2Min ?? null
    ]
  );
};

export const getHealthSnapshots = async (dates: string[]): Promise<HealthSnapshot[]> => {
  if (dates.length === 0) return [];
  const placeholders = dates.map(() => '?').join(',');
  return executeSql<HealthSnapshot>(
    `SELECT * FROM health_daily WHERE dateISO IN (${placeholders}) ORDER BY dateISO ASC`,
    dates
  );
};

export const getRecentSnapshots = async (limit = 7): Promise<HealthSnapshot[]> => {
  return executeSql<HealthSnapshot>(
    'SELECT * FROM health_daily ORDER BY dateISO DESC LIMIT ?',
    [limit]
  );
};

export const clearHealthSnapshots = async () => {
  await executeSqlNonQuery('DELETE FROM health_daily');
};
