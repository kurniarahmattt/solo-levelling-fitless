import GoogleFit, { Scopes } from 'react-native-google-fit';
import { Platform } from 'react-native';
import { HealthAdapter } from './HealthAdapter';
import { HealthSnapshot } from '~/game/types';
import { toDateKey } from '~/utils/date';

export class GoogleFitAdapter implements HealthAdapter {
  async init(): Promise<void> {
    if (Platform.OS !== 'android') return;
    await GoogleFit.checkIsAuthorized();
  }

  async isAuthorized(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    return GoogleFit.checkIsAuthorized();
  }

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    const options = {
      scopes: [
        Scopes.FITNESS_ACTIVITY_READ,
        Scopes.FITNESS_LOCATION_READ,
        Scopes.FITNESS_HEART_RATE_READ
      ]
    };
    const res = await GoogleFit.authorize(options);
    return !!res.success;
  }

  async getTodaySnapshot(): Promise<HealthSnapshot> {
    return this.getSnapshot(toDateKey());
  }

  async getSnapshot(dateISO: string): Promise<HealthSnapshot> {
    if (Platform.OS !== 'android') {
      throw new Error('GoogleFitAdapter only available on Android');
    }

    const startDate = `${dateISO}T00:00:00.000Z`;
    const endDate = `${dateISO}T23:59:59.999Z`;

    const [steps, distance, activeMin, workouts, hrZone2Min] = await Promise.all([
      this.readSteps(startDate, endDate),
      this.readDistance(startDate, endDate),
      this.readActiveMinutes(startDate, endDate),
      this.readWorkouts(startDate, endDate),
      this.readHeartRateZone2(startDate, endDate)
    ]);

    return {
      dateISO,
      steps,
      distanceKm: distance,
      activeMin,
      workouts,
      hrZone2Min
    };
  }

  private async readSteps(startDate: string, endDate: string): Promise<number> {
    const data = await GoogleFit.getDailyStepCountSamples({ startDate, endDate });
    const googleSteps = data.find((item) => item.source === 'com.google.android.gms:estimated_steps');
    return googleSteps?.steps?.reduce((sum, step) => sum + step.value, 0) ?? 0;
  }

  private async readDistance(startDate: string, endDate: string): Promise<number> {
    const data = await GoogleFit.getDailyDistanceSamples({ startDate, endDate });
    return data.reduce((sum, sample) => sum + (sample.distance || 0), 0) / 1000;
  }

  private async readActiveMinutes(startDate: string, endDate: string): Promise<number> {
    const res = await GoogleFit.getActivitySamples({ startDate, endDate });
    return res.reduce((sum, sample) => sum + (sample.duration || 0), 0) / 60000;
  }

  private async readWorkouts(startDate: string, endDate: string): Promise<number> {
    const res = await GoogleFit.getActivitySamples({ startDate, endDate });
    return res.filter((sample) => sample.activityName !== 'still').length;
  }

  private async readHeartRateZone2(startDate: string, endDate: string): Promise<number> {
    const res = await GoogleFit.getHeartRateSamples({ startDate, endDate, bucketUnit: 'MINUTE', bucketInterval: 1 });
    return res
      .filter((sample) => sample.value >= 110 && sample.value < 140)
      .reduce((sum, sample) => sum + (sample.endDate - sample.startDate) / 60000, 0);
  }
}
