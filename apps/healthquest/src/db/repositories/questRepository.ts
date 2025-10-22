import { Quest, QuestStatus } from '~/game/types';
import { executeSql, executeSqlNonQuery } from '../sqlite';

export const getQuestsByDate = async (dateISO: string): Promise<Quest[]> => {
  const rows = await executeSql<Quest>('SELECT * FROM quests WHERE dateISO = ?', [dateISO]);
  return rows;
};

export const insertQuests = async (quests: Quest[]): Promise<void> => {
  for (const quest of quests) {
    await executeSqlNonQuery(
      `INSERT OR REPLACE INTO quests (
        id, dateISO, title, description, metric, target, difficulty, xpReward, goldReward, status, completedAt, source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        quest.id,
        quest.dateISO,
        quest.title,
        quest.description,
        quest.metric,
        quest.target,
        quest.difficulty,
        quest.xpReward,
        quest.goldReward,
        quest.status,
        quest.completedAt ?? null,
        quest.source
      ]
    );
  }
};

export const updateQuestStatus = async (
  questId: string,
  status: QuestStatus,
  completedAt?: string
) => {
  await executeSqlNonQuery('UPDATE quests SET status = ?, completedAt = ? WHERE id = ?', [
    status,
    completedAt ?? null,
    questId
  ]);
};

export const deleteQuestsForDate = async (dateISO: string) => {
  await executeSqlNonQuery('DELETE FROM quests WHERE dateISO = ?', [dateISO]);
};

export const clearAllQuests = async () => {
  await executeSqlNonQuery('DELETE FROM quests');
};

export const getRecentQuestHistory = async (limit = 14): Promise<Quest[]> => {
  return executeSql<Quest>(
    'SELECT * FROM quests ORDER BY dateISO DESC, difficulty DESC LIMIT ?',
    [limit]
  );
};
