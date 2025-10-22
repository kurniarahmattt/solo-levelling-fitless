import { RuleBasedQuestGenerator } from '~/game/RuleBasedQuestGenerator';
import { HealthSnapshot } from '~/game/types';

const generator = new RuleBasedQuestGenerator();

const buildSnapshots = (
  steps: number,
  activeMin: number,
  distanceKm: number,
  workouts: number,
  hrZone2Min: number
): HealthSnapshot[] => {
  return Array.from({ length: 7 }).map((_, idx) => ({
    dateISO: `2024-04-${10 + idx}`,
    steps,
    activeMin,
    distanceKm,
    workouts,
    hrZone2Min
  }));
};

describe('RuleBasedQuestGenerator', () => {
  it('creates easy quests for low activity', async () => {
    const snapshots = buildSnapshots(3000, 10, 2, 0, 5);
    const quests = await generator.generateForDate('2024-04-18', snapshots);
    expect(quests.length).toBeGreaterThanOrEqual(3);
    const stepsQuest = quests.find((quest) => quest.metric === 'STEPS');
    expect(stepsQuest?.difficulty).toBe('EASY');
    expect(stepsQuest?.target).toBe(4500);
  });

  it('creates harder quests for higher baselines', async () => {
    const snapshots = buildSnapshots(9500, 50, 8, 2, 25);
    const quests = await generator.generateForDate('2024-04-18', snapshots);
    const distanceQuest = quests.find((quest) => quest.metric === 'DISTANCE_KM');
    expect(distanceQuest?.difficulty).toBe('HARD');
    expect(distanceQuest?.target).toBe(7);
  });
});
