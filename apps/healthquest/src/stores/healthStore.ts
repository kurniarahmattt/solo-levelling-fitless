import { Platform } from 'react-native';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { AppleHealthAdapter } from '~/adapters/health/AppleHealthAdapter';
import { GoogleFitAdapter } from '~/adapters/health/GoogleFitAdapter';
import { MockHealthAdapter } from '~/adapters/health/MockHealthAdapter';
import { HealthAdapter } from '~/adapters/health/HealthAdapter';
import { HealthSnapshot } from '~/game/types';
import { toDateKey } from '~/utils/date';
import { upsertHealthSnapshot } from '~/db/repositories/healthRepository';

interface HealthState {
  snapshot?: HealthSnapshot;
  lastSyncAt?: string;
  isUsingMock: boolean;
  setSnapshot: (snapshot: HealthSnapshot) => void;
  setAdapter: (adapter: HealthAdapter, isMock: boolean) => void;
  adapter?: HealthAdapter;
}

let activeAdapter: HealthAdapter | undefined;
let usingMock = false;
let liveSubscription: (() => void) | undefined;

const createEmptySnapshot = (): HealthSnapshot => ({
  dateISO: toDateKey(),
  steps: 0,
  activeMin: 0,
  distanceKm: 0,
  workouts: 0,
  hrZone2Min: 0
});

export const useHealthStore = create<HealthState>()(
  immer((set, get) => ({
    snapshot: undefined,
    lastSyncAt: undefined,
    isUsingMock: false,
    adapter: undefined,
    setSnapshot: (snapshot: HealthSnapshot) => {
      set((state) => {
        state.snapshot = snapshot;
        state.lastSyncAt = new Date().toISOString();
      });
      void upsertHealthSnapshot(snapshot);
    },
    setAdapter: (adapter: HealthAdapter, isMock: boolean) => {
      if (liveSubscription) {
        liveSubscription();
        liveSubscription = undefined;
      }
      activeAdapter = adapter;
      usingMock = isMock;
      set((state) => {
        state.adapter = adapter;
        state.isUsingMock = isMock;
      });
      if (adapter.subscribeLive) {
        liveSubscription = adapter.subscribeLive((partial) => {
          const current = get().snapshot ?? createEmptySnapshot();
          const merged: HealthSnapshot = { ...current, ...partial };
          get().setSnapshot(merged);
        });
      }
    }
  }))
);

const instantiateAdapter = (): HealthAdapter => {
  if (Platform.OS === 'ios') {
    return new AppleHealthAdapter();
  }
  if (Platform.OS === 'android') {
    return new GoogleFitAdapter();
  }
  return new MockHealthAdapter();
};

export const initializeHealthAdapter = async (): Promise<void> => {
  const adapter = instantiateAdapter();
  try {
    await adapter.init();
    const authorized = await adapter.isAuthorized();
    if (!authorized) {
      const granted = await adapter.requestPermissions();
      if (!granted) {
        const mock = new MockHealthAdapter();
        useHealthStore.getState().setAdapter(mock, true);
        activeAdapter = mock;
        return;
      }
    }
    useHealthStore.getState().setAdapter(adapter, false);
    activeAdapter = adapter;
  } catch (error) {
    console.warn('initializeHealthAdapter fallback to mock', error);
    const mock = new MockHealthAdapter();
    useHealthStore.getState().setAdapter(mock, true);
    activeAdapter = mock;
  }
};

export const enableMockAdapter = () => {
  const mock = new MockHealthAdapter();
  useHealthStore.getState().setAdapter(mock, true);
  activeAdapter = mock;
};

export const disableMockAdapter = async () => {
  await initializeHealthAdapter();
};

export const getTodaySnapshotFromAdapter = async (): Promise<HealthSnapshot> => {
  if (!activeAdapter) {
    await initializeHealthAdapter();
  }
  const adapter = activeAdapter ?? new MockHealthAdapter();
  const snapshot = await adapter.getTodaySnapshot();
  useHealthStore.getState().setSnapshot(snapshot);
  return snapshot;
};

export const refreshSnapshotForDate = async (dateISO: string = toDateKey()) => {
  if (!activeAdapter) {
    await initializeHealthAdapter();
  }
  const adapter = activeAdapter ?? new MockHealthAdapter();
  const snapshot = await adapter.getSnapshot(dateISO);
  useHealthStore.getState().setSnapshot(snapshot);
  return snapshot;
};

export const isUsingMockAdapter = () => usingMock;
