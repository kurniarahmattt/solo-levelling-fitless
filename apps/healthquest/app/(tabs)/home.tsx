import { useCallback, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View, Pressable, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors, spacing, typography, radii, shadows } from '~/theme';
import { useQuestStore, generateQuestsIfNeeded, evaluateQuestsAgainstSnapshot } from '~/stores/questStore';
import { useHealthStore, refreshSnapshotForDate, getTodaySnapshotFromAdapter } from '~/stores/healthStore';
import { useUserStore, levelProgress } from '~/stores/userStore';
import { Quest, HealthSnapshot } from '~/game/types';
import { toDateKey } from '~/utils/date';

const targetLabel = (quest: Quest): string => {
  switch (quest.metric) {
    case 'STEPS':
      return `${quest.target.toLocaleString()} steps`;
    case 'ACTIVE_MIN':
      return `${quest.target} min`;
    case 'DISTANCE_KM':
      return `${quest.target.toFixed(1)} km`;
    case 'WORKOUTS':
      return `${quest.target} sessions`;
    case 'HR_ZONE2_MIN':
      return `${quest.target} min`;
    default:
      return `${quest.target}`;
  }
};

const metricProgress = (quest: Quest, snapshot?: HealthSnapshot) => {
  if (!snapshot) return { current: 0, label: '0' };
  switch (quest.metric) {
    case 'STEPS':
      return { current: snapshot.steps, label: `${snapshot.steps.toLocaleString()} steps` };
    case 'ACTIVE_MIN':
      return { current: snapshot.activeMin, label: `${snapshot.activeMin} min` };
    case 'DISTANCE_KM':
      return { current: snapshot.distanceKm, label: `${snapshot.distanceKm.toFixed(2)} km` };
    case 'WORKOUTS':
      return { current: snapshot.workouts, label: `${snapshot.workouts}` };
    case 'HR_ZONE2_MIN':
      return { current: snapshot.hrZone2Min ?? 0, label: `${snapshot.hrZone2Min ?? 0} min` };
    default:
      return { current: 0, label: '0' };
  }
};

const QuestCard = ({ quest, onClaim, snapshot }: { quest: Quest; onClaim: () => void; snapshot?: HealthSnapshot }) => {
  const progress = metricProgress(quest, snapshot);
  const ratio = Math.min(1, progress.current / quest.target);
  const completed = quest.status === 'COMPLETED';
  return (
    <View style={[styles.card, completed && styles.cardCompleted]}>
      <Text style={styles.questTitle}>{quest.title}</Text>
      <Text style={styles.questDescription}>{quest.description}</Text>
      <Text style={styles.questProgress}>
        {progress.label} / {targetLabel(quest)}
      </Text>
      <View style={styles.progressBar}>
        <View style={[styles.progressInner, { width: `${ratio * 100}%` }]} />
      </View>
      <View style={styles.rewardRow}>
        <Text style={styles.rewardText}>XP {quest.xpReward}</Text>
        <Text style={styles.rewardText}>Gold {quest.goldReward}</Text>
        <Text style={styles.difficulty}>{quest.difficulty}</Text>
      </View>
      {completed && (
        <Pressable style={styles.claimButton} onPress={onClaim} accessibilityLabel={`Claim reward for ${quest.title}`}>
          <Text style={styles.claimButtonText}>Claim Reward</Text>
        </Pressable>
      )}
    </View>
  );
};

export default function HomeScreen() {
  const { quests, selectedDate } = useQuestStore();
  const { stats } = useUserStore();
  const healthSnapshot = useHealthStore((state) => state.snapshot);
  const isUsingMock = useHealthStore((state) => state.isUsingMock);
  const [refreshing, setRefreshing] = useState(false);

  const handleClaim = useCallback((quest: Quest) => {
    if (Platform.OS === 'android') {
      // eslint-disable-next-line no-void
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    Alert.alert('Reward claimed', `XP +${quest.xpReward}, Gold +${quest.goldReward}`);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    const snapshot = await refreshSnapshotForDate(selectedDate);
    await evaluateQuestsAgainstSnapshot(snapshot);
    setRefreshing(false);
  }, [selectedDate]);

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        await generateQuestsIfNeeded(toDateKey());
        const snapshot = await getTodaySnapshotFromAdapter();
        await evaluateQuestsAgainstSnapshot(snapshot);
      };
      load().catch((error) => console.warn('Home focus error', error));
    }, [])
  );

  const progress = levelProgress(stats);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Level {stats.level}</Text>
        <Text style={styles.subtitle}>XP {stats.xp} / {progress.next}</Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressInner, { width: `${progress.ratio * 100}%` }]} />
        </View>
        <Text style={styles.meta}>Gold {stats.gold}</Text>
        <Text style={styles.meta}>Streak {stats.streakDays} days</Text>
      </View>
      {isUsingMock && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>Using Mock Health Data. Grant permissions in onboarding to sync real data.</Text>
        </View>
      )}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today&apos;s Quests</Text>
        <Text style={styles.sectionMeta}>{selectedDate}</Text>
      </View>
      {quests.length === 0 ? (
        <Text style={styles.meta}>New quests arrive at 08:00. Stay tuned!</Text>
      ) : (
        quests.map((quest) => (
          <QuestCard key={quest.id} quest={quest} onClaim={() => handleClaim(quest)} snapshot={healthSnapshot} />
        ))
      )}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today&apos;s Activity</Text>
      </View>
      {healthSnapshot ? (
        <View style={styles.healthGrid}>
          <View style={styles.healthTile}>
            <Text style={styles.healthLabel}>Steps</Text>
            <Text style={styles.healthValue}>{healthSnapshot.steps.toLocaleString()}</Text>
          </View>
          <View style={styles.healthTile}>
            <Text style={styles.healthLabel}>Active Minutes</Text>
            <Text style={styles.healthValue}>{healthSnapshot.activeMin}</Text>
          </View>
          <View style={styles.healthTile}>
            <Text style={styles.healthLabel}>Distance (km)</Text>
            <Text style={styles.healthValue}>{healthSnapshot.distanceKm.toFixed(2)}</Text>
          </View>
          <View style={styles.healthTile}>
            <Text style={styles.healthLabel}>Workouts</Text>
            <Text style={styles.healthValue}>{healthSnapshot.workouts}</Text>
          </View>
          <View style={styles.healthTile}>
            <Text style={styles.healthLabel}>Zone 2 Minutes</Text>
            <Text style={styles.healthValue}>{healthSnapshot.hrZone2Min ?? 0}</Text>
          </View>
        </View>
      ) : (
        <Text style={styles.meta}>Fetching your latest activity...</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  header: {
    padding: spacing.lg
  },
  title: {
    fontSize: typography.title,
    fontWeight: '600',
    color: colors.text
  },
  subtitle: {
    fontSize: typography.body,
    color: colors.muted,
    marginTop: spacing.xs
  },
  progressBar: {
    height: 10,
    backgroundColor: '#1f2a44',
    borderRadius: radii.sm,
    marginTop: spacing.sm,
    overflow: 'hidden'
  },
  progressInner: {
    height: '100%',
    backgroundColor: colors.accent
  },
  meta: {
    fontSize: typography.body,
    color: colors.muted,
    marginTop: spacing.xs
  },
  sectionHeader: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  sectionTitle: {
    fontSize: typography.heading,
    fontWeight: '600',
    color: colors.text
  },
  sectionMeta: {
    fontSize: typography.caption,
    color: colors.muted
  },
  card: {
    backgroundColor: colors.card,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.md,
    ...shadows.card
  },
  cardCompleted: {
    borderColor: colors.accent,
    borderWidth: 1
  },
  questTitle: {
    fontSize: typography.heading,
    color: colors.text,
    fontWeight: '600'
  },
  questDescription: {
    fontSize: typography.body,
    color: colors.muted,
    marginTop: spacing.xs
  },
  questProgress: {
    fontSize: typography.body,
    color: colors.text,
    marginTop: spacing.sm
  },
  rewardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm
  },
  rewardText: {
    color: colors.accent,
    fontWeight: '600'
  },
  difficulty: {
    color: colors.accentSoft,
    fontWeight: '600'
  },
  claimButton: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    marginTop: spacing.md
  },
  claimButtonText: {
    textAlign: 'center',
    color: colors.background,
    fontWeight: '600'
  },
  banner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    padding: spacing.md,
    backgroundColor: '#2d314d',
    borderRadius: radii.md
  },
  bannerText: {
    color: colors.accentSoft,
    fontSize: typography.body
  },
  healthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    justifyContent: 'space-between'
  },
  healthTile: {
    width: '47%',
    backgroundColor: colors.card,
    padding: spacing.md,
    borderRadius: radii.md,
    marginBottom: spacing.md
  },
  healthLabel: {
    color: colors.muted,
    fontSize: typography.caption,
    marginBottom: spacing.xs
  },
  healthValue: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: '600'
  }
});
