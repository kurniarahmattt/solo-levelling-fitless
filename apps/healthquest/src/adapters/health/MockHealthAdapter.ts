import { HealthAdapter } from './HealthAdapter';
import { HealthSnapshot } from '~/game/types';
import { toDateKey } from '~/utils/date';

const baseMetrics: HealthSnapshot = {
  dateISO: toDateKey(),
  steps: 5500,
  activeMin: 42,
  distanceKm: 4.2,
  workouts: 1,
  hrZone2Min: 18
};

let mockSnapshot = { ...baseMetrics };

export const setMockSnapshot = (snapshot: Partial<HealthSnapshot>) => {
  mockSnapshot = { ...mockSnapshot, ...snapshot };
};

const randomize = (): HealthSnapshot => {
  const dateISO = toDateKey();
  return {
    dateISO,
    steps: Math.round(mockSnapshot.steps + Math.random() * 1500 - 300),
    activeMin: Math.max(0, Math.round(mockSnapshot.activeMin + Math.random() * 20 - 5)),
    distanceKm: Math.max(
      0,
      parseFloat((mockSnapshot.distanceKm + Math.random() * 1 - 0.2).toFixed(2))
    ),
    workouts: Math.max(0, mockSnapshot.workouts + (Math.random() > 0.7 ? 1 : 0)),
    hrZone2Min: Math.max(0, Math.round((mockSnapshot.hrZone2Min || 0) + Math.random() * 5))
  };
};

export class MockHealthAdapter implements HealthAdapter {
  async init(): Promise<void> {
    return Promise.resolve();
  }

  async isAuthorized(): Promise<boolean> {
    return true;
  }

  async requestPermissions(): Promise<boolean> {
    return true;
  }

  async getTodaySnapshot(): Promise<HealthSnapshot> {
    return randomize();
  }

  async getSnapshot(dateISO: string): Promise<HealthSnapshot> {
    const snapshot = randomize();
    return { ...snapshot, dateISO };
  }

  subscribeLive?(onChange: (partial: Partial<HealthSnapshot>) => void): () => void {
    const interval = setInterval(() => {
      const update = randomize();
      onChange(update);
    }, 60000);
    return () => clearInterval(interval);
  }
}
