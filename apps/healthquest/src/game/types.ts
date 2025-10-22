export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type QuestStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'EXPIRED';
export type Metric = 'STEPS' | 'ACTIVE_MIN' | 'DISTANCE_KM' | 'WORKOUTS' | 'HR_ZONE2_MIN';

export interface Quest {
  id: string;
  dateISO: string;
  title: string;
  description: string;
  metric: Metric;
  target: number;
  difficulty: Difficulty;
  xpReward: number;
  goldReward: number;
  status: QuestStatus;
  completedAt?: string;
  source: 'AI_RULE' | 'AI_LLM';
}

export interface UserStats {
  level: number;
  xp: number;
  gold: number;
  streakDays: number;
}

export type AvatarSlot = 'HAT' | 'HAIR' | 'SHIRT' | 'PANTS' | 'SHOES' | 'ACCESSORY';

export interface AvatarItem {
  id: string;
  name: string;
  slot: AvatarSlot;
  rarity: 'COMMON' | 'RARE' | 'EPIC';
  priceGold: number;
  equipped?: boolean;
}

export interface HealthSnapshot {
  dateISO: string;
  steps: number;
  activeMin: number;
  distanceKm: number;
  workouts: number;
  hrZone2Min?: number;
}
