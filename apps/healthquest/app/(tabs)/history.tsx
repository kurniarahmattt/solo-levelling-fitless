import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography, radii, shadows } from '~/theme';
import { Quest, HealthSnapshot } from '~/game/types';
import { getRecentQuestHistory } from '~/db/repositories/questRepository';
import { getRecentSnapshots } from '~/db/repositories/healthRepository';

const ChartBar = ({ label, value, max }: { label: string; value: number; max: number }) => {
  const ratio = max === 0 ? 0 : value / max;
  return (
    <View style={styles.chartRow}>
      <Text style={styles.chartLabel}>{label}</Text>
      <View style={styles.chartBarBackground}>
        <View style={[styles.chartBarFill, { width: `${Math.min(ratio, 1) * 100}%` }]} />
      </View>
      <Text style={styles.chartValue}>{Math.round(value)}</Text>
    </View>
  );
};

export default function HistoryScreen() {
  const [history, setHistory] = useState<Quest[]>([]);
  const [snapshots, setSnapshots] = useState<HealthSnapshot[]>([]);

  useEffect(() => {
    const load = async () => {
      const [quests, health] = await Promise.all([getRecentQuestHistory(21), getRecentSnapshots(7)]);
      setHistory(quests);
      setSnapshots(health.reverse());
    };
    load().catch((error) => console.warn('History load error', error));
  }, []);

  const maxSteps = Math.max(...snapshots.map((s) => s.steps), 0);
  const maxActive = Math.max(...snapshots.map((s) => s.activeMin), 0);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Quests</Text>
        {history.map((quest) => (
          <View key={quest.id} style={styles.questRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.questTitle}>{quest.title}</Text>
              <Text style={styles.questMeta}>{quest.dateISO} • {quest.status}</Text>
            </View>
            <Text style={styles.questReward}>XP {quest.xpReward}</Text>
          </View>
        ))}
        {history.length === 0 && <Text style={styles.emptyText}>Complete quests to build your history.</Text>}
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Steps (7 days)</Text>
        {snapshots.map((snapshot) => (
          <ChartBar key={`steps-${snapshot.dateISO}`} label={snapshot.dateISO} value={snapshot.steps} max={maxSteps} />
        ))}
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Active Minutes (7 days)</Text>
        {snapshots.map((snapshot) => (
          <ChartBar key={`active-${snapshot.dateISO}`} label={snapshot.dateISO} value={snapshot.activeMin} max={maxActive} />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  section: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    ...shadows.card
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.heading,
    marginBottom: spacing.md
  },
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm
  },
  questTitle: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '600'
  },
  questMeta: {
    color: colors.muted,
    fontSize: typography.caption,
    marginTop: spacing.xs
  },
  questReward: {
    color: colors.accent,
    fontWeight: '600'
  },
  emptyText: {
    color: colors.muted
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm
  },
  chartLabel: {
    width: 90,
    color: colors.muted,
    fontSize: typography.caption
  },
  chartBarBackground: {
    flex: 1,
    height: 10,
    backgroundColor: '#1f2a44',
    borderRadius: radii.sm,
    marginHorizontal: spacing.sm
  },
  chartBarFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: radii.sm
  },
  chartValue: {
    width: 60,
    color: colors.text,
    textAlign: 'right'
  }
});
