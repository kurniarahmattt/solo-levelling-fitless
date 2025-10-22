import { HealthSnapshot } from '~/game/types';

export interface HealthAdapter {
  init(): Promise<void>;
  isAuthorized(): Promise<boolean>;
  requestPermissions(): Promise<boolean>;
  getTodaySnapshot(): Promise<HealthSnapshot>;
  getSnapshot(dateISO: string): Promise<HealthSnapshot>;
  subscribeLive?(onChange: (partial: Partial<HealthSnapshot>) => void): () => void;
}

export type HealthAdapterFactory = () => HealthAdapter;
