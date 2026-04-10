import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import Card from '../components/Card';

const StatsView = ({ prs }) => {
  const [selectedEx, setSelectedEx] = useState(null);
  const exerciseNames = Object.keys(prs);
  const totalRepRecords = useMemo(
    () => exerciseNames.reduce((acc, exName) => acc + Object.keys(prs[exName].repPRs || {}).length, 0),
    [exerciseNames, prs]
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Rekorde</Text>
        <Text style={styles.subtitle}>Maximalgewicht und Wiederholungsleistung sauber nach Uebung geordnet.</Text>
      </View>

      <Card style={styles.summaryCard}>
        <View style={styles.summaryBlock}>
          <Text style={styles.summaryLabel}>Uebungen</Text>
          <Text style={styles.summaryValue}>{exerciseNames.length}</Text>
        </View>
        <View style={styles.summaryBlock}>
          <Text style={styles.summaryLabel}>Rep PRs</Text>
          <Text style={[styles.summaryValue, { color: COLORS.secondary }]}>{totalRepRecords}</Text>
        </View>
      </Card>

      <ScrollView contentContainerStyle={styles.content}>
        {exerciseNames.length === 0 ? (
          <Card outlined>
            <Text style={styles.cardTitle}>Noch keine Rekorde vorhanden</Text>
            <Text style={styles.cardText}>Beende ein Workout mit geloggten Saetzen, dann baut sich diese Ansicht automatisch auf.</Text>
          </Card>
        ) : (
          exerciseNames.map((exName) => {
            const prData = prs[exName];
            const repPrs = Object.entries(prData.repPRs || {}).sort((a, b) => b[0] - a[0]);
            const expanded = selectedEx === exName;

            return (
              <Card key={exName} onPress={() => setSelectedEx(expanded ? null : exName)} style={styles.prCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <Text style={styles.cardTitle}>{exName}</Text>
                    <Text style={styles.cardText}>{repPrs.length} Wiederholungs-Rekorde gespeichert</Text>
                  </View>
                  <View style={styles.cardHeaderRight}>
                    <Text style={styles.maxWeight}>{prData.maxWeight}kg</Text>
                    <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={COLORS.textSec} style={{ marginLeft: 10 }} />
                  </View>
                </View>

                {expanded && (
                  <View style={styles.expandedBlock}>
                    <Text style={styles.expandedLabel}>Bestleistungen</Text>
                    {repPrs.length === 0 ? (
                      <Text style={styles.cardText}>Noch keine Wiederholungsdaten vorhanden.</Text>
                    ) : (
                      repPrs.map(([weight, reps]) => (
                        <View key={weight} style={styles.repRow}>
                          <View style={styles.repChip}>
                            <Text style={styles.repChipText}>{weight} kg</Text>
                          </View>
                          <Text style={styles.repValue}>{reps} Wiederholungen</Text>
                        </View>
                      ))
                    )}
                  </View>
                )}
              </Card>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    padding: 20,
  },
  header: {
    marginBottom: 18,
  },
  screenTitle: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '900',
  },
  subtitle: {
    color: COLORS.textSec,
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceRaised,
  },
  summaryBlock: {
    flex: 1,
  },
  summaryLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  summaryValue: {
    color: COLORS.primary,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 8,
  },
  content: {
    paddingBottom: 110,
  },
  prCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardHeaderLeft: {
    flex: 1,
    marginRight: 12,
  },
  cardHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 18,
  },
  maxWeight: {
    color: COLORS.success,
    fontWeight: '800',
    fontSize: 18,
  },
  expandedBlock: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 14,
  },
  expandedLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  repRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  repChip: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  repChipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  repValue: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },
});

export default StatsView;
