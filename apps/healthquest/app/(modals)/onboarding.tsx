import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography, radii } from '~/theme';
import { initializeHealthAdapter, enableMockAdapter } from '~/stores/healthStore';

export default function OnboardingModal() {
  const [loading, setLoading] = useState(false);

  const handleRequest = async () => {
    setLoading(true);
    try {
      await initializeHealthAdapter();
      Alert.alert('All set', 'Health data permissions have been processed.');
    } catch (error) {
      console.warn('Permission error', error);
      Alert.alert('Permissions denied', 'Mock data will be used until you grant access.');
    } finally {
      setLoading(false);
    }
  };

  const handleMock = () => {
    enableMockAdapter();
    Alert.alert('Mock adapter enabled', 'You can explore the app using sample data.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Welcome to HealthQuest</Text>
      <Text style={styles.subtitle}>We gamify your daily activities using HealthKit or Google Fit.</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Permissions required</Text>
        <Text style={styles.cardText}>• Steps & distance</Text>
        <Text style={styles.cardText}>• Active minutes & workouts</Text>
        <Text style={styles.cardText}>• Heart rate zone 2 minutes</Text>
        <Text style={styles.cardText}>We only store daily aggregates and quest progress.</Text>
      </View>
      <Pressable style={styles.primaryButton} onPress={handleRequest} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Processing...' : 'Grant Permissions'}</Text>
      </Pressable>
      <Pressable style={styles.secondaryButton} onPress={handleMock}>
        <Text style={styles.secondaryButtonText}>Use Mock Data</Text>
      </Pressable>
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
    fontSize: typography.title,
    color: colors.text,
    fontWeight: '600'
  },
  subtitle: {
    color: colors.muted,
    fontSize: typography.body,
    marginTop: spacing.sm,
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
  cardText: {
    color: colors.muted,
    marginBottom: spacing.xs
  },
  primaryButton: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.md,
    borderRadius: radii.md
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.accent,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    marginTop: spacing.md
  },
  buttonText: {
    textAlign: 'center',
    color: colors.background,
    fontWeight: '600'
  },
  secondaryButtonText: {
    textAlign: 'center',
    color: colors.accent,
    fontWeight: '600'
  }
});
