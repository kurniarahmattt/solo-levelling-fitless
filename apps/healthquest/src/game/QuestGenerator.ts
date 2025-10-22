import { Quest, HealthSnapshot } from './types';

export interface QuestGenerator {
  generateForDate(dateISO: string, snapshots: HealthSnapshot[]): Promise<Quest[]>;
}

export interface QuestGenerationContext {
  dateISO: string;
  snapshots: HealthSnapshot[];
}
