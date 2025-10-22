import AppleHealthKit, { HealthKitPermissions } from 'react-native-health';
import { Platform } from 'react-native';
import { HealthAdapter } from './HealthAdapter';
import { HealthSnapshot } from '~/game/types';
import { toDateKey } from '~/utils/date';

const permissions: HealthKitPermissions = {
  permissions: {
    read: [
      AppleHealthKit.Constants.Permissions.StepCount,
      AppleHealthKit.Constants.Permissions.ActiveEnergyBurned,
      AppleHealthKit.Constants.Permissions.DistanceWalkingRunning,
      AppleHealthKit.Constants.Permissions.HeartRate,
      AppleHealthKit.Constants.Permissions.Workout
    ],
    write: []
  }
};

export class AppleHealthAdapter implements HealthAdapter {
  async init(): Promise<void> {
    if (Platform.OS !== 'ios') return;
    await new Promise<void>((resolve, reject) => {
      AppleHealthKit.initHealthKit(permissions, (error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  async isAuthorized(): Promise<boolean> {
    if (Platform.OS !== 'ios') return false;
    return new Promise((resolve) => {
      AppleHealthKit.getAuthStatus(permissions, (err, results) => {
        if (err) {
          resolve(false);
          return;
        }
        resolve(results.permissions.read === 2);
      });
    });
  }

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'ios') return false;
    try {
      await this.init();
      return true;
    } catch (error) {
      console.warn('AppleHealthAdapter requestPermissions error', error);
      return false;
    }
  }

  async getTodaySnapshot(): Promise<HealthSnapshot> {
    return this.getSnapshot(toDateKey());
  }

  async getSnapshot(dateISO: string): Promise<HealthSnapshot> {
    if (Platform.OS !== 'ios') {
      throw new Error('AppleHealthAdapter only available on iOS');
    }

    const [steps, activeMin, distance, workouts, hrZone2Min] = await Promise.all([
      this.readQuantitySample('StepCount', dateISO),
      this.readActiveMinutes(dateISO),
      this.readQuantitySample('DistanceWalkingRunning', dateISO, 1000),
      this.readWorkoutCount(dateISO),
      this.readHeartRateZone2Minutes(dateISO)
    ]);

    return {
      dateISO,
      steps,
      activeMin,
      distanceKm: distance,
      workouts,
      hrZone2Min
    };
  }

  private async readQuantitySample(
    type: keyof typeof AppleHealthKit.Constants.Permissions,
    dateISO: string,
    divisor = 1
  ): Promise<number> {
    return new Promise((resolve) => {
      AppleHealthKit.getSamples(
        {
          startDate: `${dateISO}T00:00:00.000Z`,
          endDate: `${dateISO}T23:59:59.999Z`,
          type: AppleHealthKit.Constants.Permissions[type]
        },
        (error, results) => {
          if (error || !results) {
            resolve(0);
            return;
          }
          const total = results.reduce((sum: number, sample: any) => sum + sample.value, 0);
          resolve(total / divisor);
        }
      );
    });
  }

  private async readActiveMinutes(dateISO: string): Promise<number> {
    return new Promise((resolve) => {
      AppleHealthKit.getDailyActiveEnergyBurnedSamples(
        {
          startDate: `${dateISO}T00:00:00.000Z`,
          endDate: `${dateISO}T23:59:59.999Z`
        },
        (error, results) => {
          if (error || !results) {
            resolve(0);
            return;
          }
          const minutes = results.reduce((sum: number, sample: any) => sum + (sample.duration || 0), 0) / 60;
          resolve(minutes);
        }
      );
    });
  }

  private async readWorkoutCount(dateISO: string): Promise<number> {
    return new Promise((resolve) => {
      AppleHealthKit.getSamples(
        {
          startDate: `${dateISO}T00:00:00.000Z`,
          endDate: `${dateISO}T23:59:59.999Z`,
          type: AppleHealthKit.Constants.Permissions.Workout
        },
        (error, results) => {
          if (error || !results) {
            resolve(0);
            return;
          }
          resolve(results.length);
        }
      );
    });
  }

  private async readHeartRateZone2Minutes(dateISO: string): Promise<number> {
    return new Promise((resolve) => {
      AppleHealthKit.getHeartRateSamples(
        {
          startDate: `${dateISO}T00:00:00.000Z`,
          endDate: `${dateISO}T23:59:59.999Z`
        },
        (error, results) => {
          if (error || !results) {
            resolve(0);
            return;
          }
          const minutes = results
            .filter((sample: any) => sample.value >= 120 && sample.value < 150)
            .reduce((sum: number, sample: any) => sum + (sample.endDate - sample.startDate) / 60000, 0);
          resolve(minutes);
        }
      );
    });
  }
}
