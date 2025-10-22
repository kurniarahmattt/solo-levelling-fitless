import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '~/theme';
import { enableMockAdapter, disableMockAdapter, getTodaySnapshotFromAdapter, useHealthStore } from '~/stores/healthStore';
import { generateQuestsIfNeeded, evaluateQuestsAgainstSnapshot } from '~/stores/questStore';
import { useAvatarStore } from '~/stores/avatarStore';
import { useUserStore } from '~/stores/userStore';
import { clearHealthSnapshots } from '~/db/repositories/healthRepository';
import { clearAllQuests } from '~/db/repositories/questRepository';

export default function DevToolsModal() {
  const usingMock = useHealthStore((state) => state.isUsingMock);

  const handleMockToggle = () => {
    if (usingMock) {
      disableMockAdapter().catch((error) => console.warn('Disable mock error', error));
    } else {
      enableMockAdapter();
    }
  };

  const handleSeed = async () => {
    await useAvatarStore.getState().hydrate();
    Alert.alert('Seeded', 'Shop items refreshed.');
  };

  const handleResetData = async () => {
    await Promise.all([
      useAvatarStore.getState().reset(),
      useUserStore.getState().resetProgress(),
      clearHealthSnapshots(),
      clearAllQuests()
    ]);
    Alert.alert('Data cleared', 'All local data removed.');
  };

  const handleReevaluate = async () => {
    const snapshot = await getTodaySnapshotFromAdapter();
    await generateQuestsIfNeeded(snapshot.dateISO);
    await evaluateQuestsAgainstSnapshot(snapshot);
    Alert.alert('Synced', 'Quests re-evaluated against latest snapshot.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Developer Tools</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Health Adapter</Text>
        <Text style={styles.cardSubtitle}>{usingMock ? 'Mock data active' : 'Live health data active'}</Text>
        <Pressable style={styles.primaryButton} onPress={handleMockToggle}>
          <Text style={styles.buttonText}>{usingMock ? 'Disable Mock Adapter' : 'Enable Mock Adapter'}</Text>
        </Pressable>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Data</Text>
        <Pressable style={styles.primaryButton} onPress={handleSeed}>
          <Text style={styles.buttonText}>Reseed Shop Items</Text>
        </Pressable>
        <Pressable style={[styles.primaryButton, styles.destructive]} onPress={handleResetData}>
          <Text style={styles.buttonText}>Delete All Local Data</Text>
        </Pressable>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quests</Text>
        <Pressable style={styles.primaryButton} onPress={handleReevaluate}>
          <Text style={styles.buttonText}>Re-evaluate Today&apos;s Quests</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  content: {
    padding: spacing.lg
  },
  title: {
    color: colors.text,
    fontSize: typography.title,
    fontWeight: '600',
    marginBottom: spacing.lg
  },
  card: {
    backgroundColor: colors.card,
    padding: spacing.lg,
    borderRadius: radii.md,
    marginBottom: spacing.lg
  },
  cardTitle: {
    color: colors.text,
    fontSize: typography.heading,
    marginBottom: spacing.sm
  },
  cardSubtitle: {
    color: colors.muted,
    marginBottom: spacing.sm
  },
  primaryButton: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    marginTop: spacing.sm
  },
  destructive: {
    backgroundColor: '#d24d57'
  },
  buttonText: {
    color: colors.background,
    textAlign: 'center',
    fontWeight: '600'
  }
});
