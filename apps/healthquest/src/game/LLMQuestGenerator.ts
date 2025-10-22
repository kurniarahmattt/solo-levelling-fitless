import { QuestGenerator } from './QuestGenerator';
import { Quest, HealthSnapshot } from './types';
import { v4 as uuidv4 } from 'uuid';

export interface LLMQuestGenerator extends QuestGenerator {
  configure(apiKey: string): void;
}

export class StubLLMQuestGenerator implements LLMQuestGenerator {
  configure(_apiKey: string): void {
    // Intentionally left blank for future integration
  }

  async generateForDate(dateISO: string, snapshots: HealthSnapshot[]): Promise<Quest[]> {
    const latest = snapshots[snapshots.length - 1];
    const quests: Quest[] = [
      {
        id: `${dateISO}-llm-steps-${uuidv4()}`,
        dateISO,
        title: 'Mindful Morning Walk',
        description: 'Take a brisk walk before breakfast to energize your day.',
        metric: 'STEPS',
        target: Math.max(4000, latest?.steps ? Math.round(latest.steps * 0.8) : 4000),
        difficulty: 'MEDIUM',
        xpReward: 60,
        goldReward: 30,
        status: 'PENDING',
        source: 'AI_LLM'
      },
      {
        id: `${dateISO}-llm-zone2-${uuidv4()}`,
        dateISO,
        title: 'Steady Zone 2 Session',
        description: 'Maintain a calm cadence to keep your heart in zone 2.',
        metric: 'HR_ZONE2_MIN',
        target: latest?.hrZone2Min ? latest.hrZone2Min + 5 : 15,
        difficulty: 'MEDIUM',
        xpReward: 60,
        goldReward: 30,
        status: 'PENDING',
        source: 'AI_LLM'
      }
    ];
    return quests;
  }
}
