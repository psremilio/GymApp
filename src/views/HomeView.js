import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import { getSmartSuggestions } from '../logic/reducer';
import Card from '../components/Card';
import BodyModel from '../components/BodyModel';

const formatDuration = (seconds = 0) => {
  const mins = Math.max(0, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
};

const HomeView = ({ state, dispatch, setView }) => {
  const todayCals = state.foodLog.reduce((acc, item) => acc + item.kcal, 0);
  const kcalGoal = state.user.goals.kcal || 1;
  const progress = Math.min(todayCals / kcalGoal, 1);
  const remainingCals = Math.max(kcalGoal - todayCals, 0);
  const prCount = Object.values(state.prs).reduce(
    (acc, pr) => acc + Object.keys(pr.repPRs || {}).length + (pr.maxWeight > 0 ? 1 : 0),
    0
  );
  const recoveryCount = Object.keys(state.muscleIntensity || {}).length;
  const recentWorkouts = state.history.slice(-3).reverse();
  const lastWorkoutReport = state.lastWorkoutReport;
  const suggestion = useMemo(
    () => getSmartSuggestions(state.foodLog, state.user.goals, state.foodDB),
    [state.foodLog, state.foodDB, state.user.goals]
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Daily gym board</Text>
          <Text style={styles.username}>{state.user.name}</Text>
        </View>
        <View style={styles.profileBtn}>
          <Feather name="user" size={20} color={COLORS.text} />
        </View>
      </View>

      <Card style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>Today</Text>
          </View>
          <Text style={styles.heroMeta}>{todayCals} / {kcalGoal} kcal</Text>
        </View>

        <Text style={styles.heroTitle}>Training, food and recovery in one flow.</Text>
        <Text style={styles.heroText}>
          {remainingCals > 0 ? `${remainingCals} kcal offen fuer dein Tagesziel.` : 'Kalorienziel heute erreicht.'}
        </Text>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>

        <View style={styles.heroActions}>
          <TouchableOpacity style={styles.heroActionPrimary} onPress={() => setView('planner')} activeOpacity={0.85}>
            <Feather name="zap" size={16} color={COLORS.bg} />
            <Text style={styles.heroActionPrimaryText}>Plan starten</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.heroActionSecondary} onPress={() => setView('nutrition')} activeOpacity={0.85}>
            <Feather name="plus" size={16} color={COLORS.text} />
            <Text style={styles.heroActionSecondaryText}>Food loggen</Text>
          </TouchableOpacity>
        </View>
      </Card>

      <View style={styles.metricsRow}>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>PRs</Text>
          <Text style={styles.metricValue}>{prCount}</Text>
          <Text style={styles.metricMeta}>aktive Rekorde</Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>Workouts</Text>
          <Text style={styles.metricValue}>{state.history.length}</Text>
          <Text style={styles.metricMeta}>gesamte Sessions</Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>Recovery</Text>
          <Text style={[styles.metricValue, { color: COLORS.secondary }]}>{recoveryCount}</Text>
          <Text style={styles.metricMeta}>aktive Zonen</Text>
        </Card>
      </View>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Quick access</Text>
      </View>
      <View style={styles.quickGrid}>
        <Card style={styles.quickCard} onPress={() => setView('planner')}>
          <Feather name="activity" size={20} color={COLORS.primary} />
          <Text style={styles.quickTitle}>Workout planner</Text>
          <Text style={styles.quickText}>Muskelgruppen waehlen und direkt Vorschlaege bekommen.</Text>
        </Card>
        <Card style={styles.quickCard} onPress={() => setView('stats')}>
          <Feather name="bar-chart-2" size={20} color={COLORS.secondary} />
          <Text style={styles.quickTitle}>Leistungsdaten</Text>
          <Text style={styles.quickText}>PRs, Verlauf und saubere Wiederholungsdaten im Blick.</Text>
        </Card>
      </View>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Smart coach</Text>
      </View>
      <Card style={styles.suggestionCard} onPress={() => suggestion.food && dispatch({ type: 'ADD_FOOD', payload: suggestion.food })}>
        <View style={[styles.iconShell, { backgroundColor: suggestion.color === COLORS.success ? '#08271C' : COLORS.surfaceAlt }]}>
          <MaterialCommunityIcons name={suggestion.icon} size={24} color={suggestion.color} />
        </View>
        <View style={styles.suggestionContent}>
          <Text style={styles.cardTitle}>{suggestion.title}</Text>
          <Text style={styles.cardText}>{suggestion.text}</Text>
        </View>
        <Feather name="arrow-up-right" size={18} color={COLORS.textSec} />
      </Card>

      {lastWorkoutReport && (
        <>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Last workout heatmap</Text>
            <TouchableOpacity onPress={() => dispatch({ type: 'SHOW_WORKOUT_REPORT' })} activeOpacity={0.85}>
              <Text style={styles.sectionAction}>Details</Text>
            </TouchableOpacity>
          </View>
          <Card style={styles.recoveryCard}>
            <Text style={styles.cardTitle}>{lastWorkoutReport.workoutName}</Text>
            <Text style={styles.cardText}>Gewichtete Verteilung aus dem letzten beendeten Workout.</Text>
            <BodyModel
              subMuscleHeatmap={lastWorkoutReport.subMuscleIntensity}
              muscleIntensity={lastWorkoutReport.muscleIntensity}
              showLegend={false}
            />
            <View style={styles.workoutMetaRow}>
              {lastWorkoutReport.topTargets.slice(0, 3).map((target) => (
                <View key={target.subMuscleId} style={styles.workoutMetaChip}>
                  <Feather name="activity" size={13} color={COLORS.primary} />
                  <Text style={styles.workoutMetaText}>{target.label}</Text>
                </View>
              ))}
            </View>
          </Card>
        </>
      )}

      {recoveryCount > 0 && (
        <>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Recovery map</Text>
            <Text style={styles.sectionMeta}>letzte Belastung</Text>
          </View>
          <Card style={styles.recoveryCard}>
            <BodyModel muscleIntensity={state.muscleIntensity} />
          </Card>
        </>
      )}

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Letzte workouts</Text>
        {state.history.length > 0 && (
          <TouchableOpacity onPress={() => setView('stats')} activeOpacity={0.85}>
            <Text style={styles.sectionAction}>Mehr sehen</Text>
          </TouchableOpacity>
        )}
      </View>

      {recentWorkouts.length === 0 ? (
        <Card outlined style={styles.emptyCard}>
          <Text style={styles.cardTitle}>Noch keine Session gespeichert</Text>
          <Text style={styles.cardText}>Starte im Planer ein Workout, dann erscheinen hier deine letzten Eintraege.</Text>
        </Card>
      ) : (
        recentWorkouts.map((workout, index) => (
          <Card key={`${workout.name}-${workout.endTime}-${index}`} style={styles.workoutCard}>
            <View style={styles.workoutHeader}>
              <View>
                <Text style={styles.cardTitle}>{workout.name}</Text>
                <Text style={styles.cardText}>{new Date(workout.endTime).toLocaleDateString()}</Text>
              </View>
              <View style={styles.workoutBadge}>
                <Text style={styles.workoutBadgeText}>{Object.keys(workout.logs || {}).length} Ex</Text>
              </View>
            </View>

            <View style={styles.workoutMetaRow}>
              <View style={styles.workoutMetaChip}>
                <Feather name="clock" size={13} color={COLORS.secondary} />
                <Text style={styles.workoutMetaText}>{formatDuration(workout.duration)}</Text>
              </View>
              <View style={styles.workoutMetaChip}>
                <Feather name="check-circle" size={13} color={COLORS.success} />
                <Text style={styles.workoutMetaText}>{Object.keys(workout.logs || {}).length} Uebungen</Text>
              </View>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: 20,
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  greeting: {
    color: COLORS.textSec,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  username: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '900',
    marginTop: 4,
  },
  profileBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  heroCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  heroBadge: {
    backgroundColor: COLORS.primaryMuted,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  heroBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  heroMeta: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    color: COLORS.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
    maxWidth: '90%',
  },
  heroText: {
    color: COLORS.textSec,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 16,
  },
  progressTrack: {
    height: 10,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 999,
  },
  heroActions: {
    flexDirection: 'row',
    marginTop: 18,
  },
  heroActionPrimary: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  heroActionPrimaryText: {
    color: COLORS.bg,
    fontWeight: '800',
    marginLeft: 8,
  },
  heroActionSecondary: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  heroActionSecondaryText: {
    color: COLORS.text,
    fontWeight: '700',
    marginLeft: 8,
  },
  metricsRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  metricCard: {
    flex: 1,
    marginRight: 8,
    marginBottom: 0,
  },
  metricLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  metricValue: {
    color: COLORS.primary,
    fontSize: 28,
    fontWeight: '900',
  },
  metricMeta: {
    color: COLORS.textSec,
    fontSize: 12,
    marginTop: 4,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  sectionAction: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  quickGrid: {
    flexDirection: 'row',
  },
  quickCard: {
    flex: 1,
    marginRight: 8,
    minHeight: 148,
  },
  quickTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 14,
    marginBottom: 6,
  },
  quickText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 19,
  },
  suggestionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceRaised,
  },
  iconShell: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  suggestionContent: {
    flex: 1,
  },
  recoveryCard: {
    paddingTop: 14,
  },
  workoutCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  workoutBadge: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  workoutBadgeText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },
  workoutMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
  },
  workoutMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
    marginBottom: 8,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  workoutMetaText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 6,
  },
  emptyCard: {
    marginBottom: 0,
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
    lineHeight: 19,
  },
});

export default HomeView;
