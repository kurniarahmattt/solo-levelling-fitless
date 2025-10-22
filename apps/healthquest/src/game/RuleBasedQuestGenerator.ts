import { QuestGenerator } from './QuestGenerator';
import { Difficulty, Metric, Quest, HealthSnapshot } from './types';
import { v4 as uuidv4 } from 'uuid';

const metricTargets: Record<Metric, (avg: number) => { target: number; difficulty: Difficulty }> = {
  STEPS: (avg) => {
    if (avg < 5000) {
      return { target: 4500, difficulty: 'EASY' };
    }
    if (avg < 8000) {
      return { target: 7000, difficulty: 'MEDIUM' };
    }
    return { target: 10000, difficulty: 'HARD' };
  },
  ACTIVE_MIN: (avg) => {
    if (avg < 20) {
      return { target: 20, difficulty: 'EASY' };
    }
    if (avg < 40) {
      return { target: 35, difficulty: 'MEDIUM' };
    }
    return { target: 50, difficulty: 'HARD' };
  },
  DISTANCE_KM: (avg) => {
    if (avg < 3) {
      return { target: 3, difficulty: 'EASY' };
    }
    if (avg < 6) {
      return { target: 5, difficulty: 'MEDIUM' };
    }
    return { target: 7, difficulty: 'HARD' };
  },
  WORKOUTS: (avg) => {
    if (avg < 0.5) {
      return { target: 1, difficulty: 'EASY' };
    }
    if (avg < 1.5) {
      return { target: 2, difficulty: 'MEDIUM' };
    }
    return { target: 3, difficulty: 'HARD' };
  },
  HR_ZONE2_MIN: (avg) => {
    if (avg < 10) {
      return { target: 10, difficulty: 'EASY' };
    }
    if (avg < 20) {
      return { target: 18, difficulty: 'MEDIUM' };
    }
    return { target: 25, difficulty: 'HARD' };
  }
};

const rewardForDifficulty: Record<Difficulty, { xp: number; gold: number }> = {
  EASY: { xp: 20, gold: 10 },
  MEDIUM: { xp: 50, gold: 25 },
  HARD: { xp: 100, gold: 50 }
};

const metricDescriptions: Record<Metric, (target: number) => { title: string; description: string }> = {
  STEPS: (target) => ({
    title: `Walk ${target.toLocaleString()} steps`,
    description: 'Explore the world on foot and log your steps.'
  }),
  ACTIVE_MIN: (target) => ({
    title: `${target} active minutes`,
    description: 'Stay moving to keep your streak alive.'
  }),
  DISTANCE_KM: (target) => ({
    title: `Cover ${target} km`,
    description: 'Run, walk or cycle to build endurance.'
  }),
  WORKOUTS: (target) => ({
    title: `Complete ${target} workout${target > 1 ? 's' : ''}`,
    description: 'Any workout counts—strength, cardio or yoga.'
  }),
  HR_ZONE2_MIN: (target) => ({
    title: `${target} min in heart rate zone 2`,
    description: 'Maintain a steady pace in your aerobic sweet spot.'
  })
};

const metricOrder: Metric[] = ['STEPS', 'ACTIVE_MIN', 'DISTANCE_KM', 'WORKOUTS', 'HR_ZONE2_MIN'];

const averageMetric = (snapshots: HealthSnapshot[], metric: Metric): number => {
  const totals = snapshots.reduce((sum, snapshot) => {
    switch (metric) {
      case 'STEPS':
        return sum + snapshot.steps;
      case 'ACTIVE_MIN':
        return sum + snapshot.activeMin;
      case 'DISTANCE_KM':
        return sum + snapshot.distanceKm;
      case 'WORKOUTS':
        return sum + snapshot.workouts;
      case 'HR_ZONE2_MIN':
        return sum + (snapshot.hrZone2Min || 0);
      default:
        return sum;
    }
  }, 0);
  return totals / Math.max(1, snapshots.length);
};

const createQuest = (metric: Metric, target: number, difficulty: Difficulty, dateISO: string): Quest => {
  const rewards = rewardForDifficulty[difficulty];
  const { title, description } = metricDescriptions[metric](target);
  return {
    id: `${dateISO}-${metric}-${uuidv4()}`,
    dateISO,
    title,
    description,
    metric,
    target,
    difficulty,
    xpReward: rewards.xp,
    goldReward: rewards.gold,
    status: 'PENDING',
    source: 'AI_RULE'
  };
};

export class RuleBasedQuestGenerator implements QuestGenerator {
  async generateForDate(dateISO: string, snapshots: HealthSnapshot[]): Promise<Quest[]> {
    const averageSnapshots = snapshots.slice(-7);
    const metricsWithTargets = metricOrder
      .map((metric) => {
        const avg = averageMetric(averageSnapshots, metric);
        const { target, difficulty } = metricTargets[metric](avg);
        return { metric, target, difficulty };
      })
      .sort((a, b) => metricOrder.indexOf(a.metric) - metricOrder.indexOf(b.metric));

    const questCount = Math.min(5, Math.max(3, metricsWithTargets.length));
    const selected = metricsWithTargets.slice(0, questCount);
    return selected.map(({ metric, target, difficulty }) => createQuest(metric, target, difficulty, dateISO));
  }
}
