import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity, Dimensions } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import { getSmartSuggestions, calculateDailySummary, analyzeDeficiencies } from '../logic/reducer';
import Card from '../components/Card';
import BodyModel from '../components/BodyModel';
import { ProgressRing } from '../components/WeeklySummaryChart';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Quick Action Button
const QuickAction = ({ icon, label, color, onPress }) => (
  <TouchableOpacity style={styles.quickAction} onPress={onPress} activeOpacity={0.7}>
    <View style={[styles.quickActionIcon, { backgroundColor: `${color}15` }]}>
      <MaterialCommunityIcons name={icon} size={24} color={color} />
    </View>
    <Text style={styles.quickActionLabel}>{label}</Text>
  </TouchableOpacity>
);

// Streak Badge
const StreakBadge = ({ streak }) => {
  if (streak === 0) return null;

  return (
    <View style={styles.streakBadge}>
      <MaterialCommunityIcons name="fire" size={16} color="#FF6B35" />
      <Text style={styles.streakText}>{streak} Tage Streak</Text>
    </View>
  );
};

const HomeView = ({ state, dispatch, setView }) => {
  // Tagesübersicht
  const todaySummary = useMemo(() =>
    calculateDailySummary(state.foodLog), [state.foodLog]);

  // Kalorien-Fortschritt
  const kcalProgress = Math.min(todaySummary.kcal / state.user.goals.kcal, 1);
  const remainingKcal = Math.max(state.user.goals.kcal - todaySummary.kcal, 0);

  // Smart Suggestion
  const suggestion = useMemo(() =>
    getSmartSuggestions(state.foodLog, state.user.goals, state.foodDB),
    [state.foodLog, state.foodDB]);

  // Deficiency Check
  const deficiencyData = useMemo(() =>
    analyzeDeficiencies(state.nutritionHistory, state.user.goals, 7),
    [state.nutritionHistory, state.user.goals]);

  const hasDeficiencies = deficiencyData.deficiencies?.length > 0;

  // Letzte Workouts zählen
  const lastWorkoutIntensity = Object.keys(state.muscleIntensity).length > 0;

  // Streak berechnen (vereinfacht)
  const streak = useMemo(() => {
    let count = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 365; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(checkDate.getDate() - i);
      const dateKey = checkDate.toISOString().split('T')[0];

      const hasFood = (state.nutritionHistory[dateKey] || []).length > 0;
      const hasWorkout = state.history.some(w => {
        const wDate = new Date(w.endTime);
        wDate.setHours(0, 0, 0, 0);
        return wDate.getTime() === checkDate.getTime();
      });

      if (hasFood || hasWorkout) {
        count++;
      } else if (i > 0) {
        break;
      }
    }

    return count;
  }, [state.nutritionHistory, state.history]);

  // PR Anzahl
  const prCount = Object.values(state.prs).reduce((acc, pr) =>
    acc + Object.keys(pr.repPRs || {}).length + (pr.maxWeight > 0 ? 1 : 0), 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Willkommen zurück,</Text>
          <Text style={styles.username}>{state.user.name} 💪</Text>
        </View>
        <View style={styles.headerRight}>
          <StreakBadge streak={streak} />
          <View style={styles.profileBtn}>
            <Feather name="user" size={22} color={COLORS.text} />
          </View>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.quickStatsRow}>
        <Card style={styles.quickStatCard} onPress={() => setView('nutrition')}>
          <View style={styles.quickStatHeader}>
            <Text style={styles.quickStatLabel}>Heute</Text>
            {kcalProgress >= 0.9 && (
              <MaterialCommunityIcons name="check-circle" size={16} color={COLORS.success} />
            )}
          </View>
          <ProgressRing
            value={todaySummary.kcal}
            maxValue={state.user.goals.kcal}
            size={70}
            color={kcalProgress >= 0.9 ? COLORS.success : COLORS.primary}
          />
          <Text style={styles.quickStatValue}>{todaySummary.kcal}</Text>
          <Text style={styles.quickStatUnit}>von {state.user.goals.kcal} kcal</Text>
        </Card>

        <Card style={styles.quickStatCard} onPress={() => setView('stats')}>
          <View style={styles.quickStatHeader}>
            <Text style={styles.quickStatLabel}>Rekorde</Text>
            <MaterialCommunityIcons name="trophy" size={16} color={COLORS.success} />
          </View>
          <Text style={styles.bigStatValue}>{prCount}</Text>
          <Text style={styles.quickStatUnit}>PRs gesetzt</Text>
          <View style={styles.workoutCount}>
            <Text style={styles.workoutCountValue}>{state.history.length}</Text>
            <Text style={styles.workoutCountLabel}>Workouts</Text>
          </View>
        </Card>
      </View>

      {/* Makro-Übersicht */}
      <Card>
        <View style={styles.macroHeader}>
          <Text style={styles.sectionTitle}>Makros heute</Text>
          <TouchableOpacity onPress={() => setView('nutrition')}>
            <Text style={styles.sectionLink}>Details</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.macroRow}>
          <View style={styles.macroItem}>
            <View style={[styles.macroDot, { backgroundColor: COLORS.chart.p }]} />
            <View style={styles.macroInfo}>
              <Text style={styles.macroName}>Protein</Text>
              <Text style={styles.macroValue}>{Math.round(todaySummary.p)}g</Text>
            </View>
            <View style={styles.macroBar}>
              <View style={[styles.macroBarFill, { width: `${Math.min((todaySummary.p / state.user.goals.p) * 100, 100)}%`, backgroundColor: COLORS.chart.p }]} />
            </View>
          </View>
          <View style={styles.macroItem}>
            <View style={[styles.macroDot, { backgroundColor: COLORS.chart.c }]} />
            <View style={styles.macroInfo}>
              <Text style={styles.macroName}>Carbs</Text>
              <Text style={styles.macroValue}>{Math.round(todaySummary.c)}g</Text>
            </View>
            <View style={styles.macroBar}>
              <View style={[styles.macroBarFill, { width: `${Math.min((todaySummary.c / state.user.goals.c) * 100, 100)}%`, backgroundColor: COLORS.chart.c }]} />
            </View>
          </View>
          <View style={styles.macroItem}>
            <View style={[styles.macroDot, { backgroundColor: COLORS.chart.f }]} />
            <View style={styles.macroInfo}>
              <Text style={styles.macroName}>Fett</Text>
              <Text style={styles.macroValue}>{Math.round(todaySummary.f)}g</Text>
            </View>
            <View style={styles.macroBar}>
              <View style={[styles.macroBarFill, { width: `${Math.min((todaySummary.f / state.user.goals.f) * 100, 100)}%`, backgroundColor: COLORS.chart.f }]} />
            </View>
          </View>
        </View>
      </Card>

      {/* Deficiency Warning */}
      {hasDeficiencies && (
        <Card style={styles.warningCard} onPress={() => setView('nutrition')}>
          <View style={styles.warningContent}>
            <MaterialCommunityIcons name="alert-circle" size={28} color={COLORS.warning} />
            <View style={styles.warningText}>
              <Text style={styles.warningTitle}>Nährstoffmängel erkannt</Text>
              <Text style={styles.warningSubtitle}>
                {deficiencyData.deficiencies.length} Nährstoffe unter Ziel
              </Text>
            </View>
            <Feather name="chevron-right" size={24} color={COLORS.textSec} />
          </View>
        </Card>
      )}

      {/* Smart Coach */}
      <Text style={styles.sectionTitle}>Smart Coach</Text>
      <Card
        style={[styles.suggestionCard, { borderLeftColor: suggestion.color }]}
        onPress={() => suggestion.food && dispatch({ type: 'ADD_FOOD', payload: suggestion.food })}
      >
        <MaterialCommunityIcons name={suggestion.icon} size={32} color={suggestion.color} />
        <View style={styles.suggestionText}>
          <Text style={styles.suggestionTitle}>{suggestion.title}</Text>
          <Text style={styles.suggestionSubtitle}>{suggestion.text}</Text>
        </View>
        {suggestion.food && (
          <View style={styles.suggestionAction}>
            <Feather name="plus" size={20} color={COLORS.primary} />
          </View>
        )}
      </Card>

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Schnellaktionen</Text>
      <View style={styles.quickActionsRow}>
        <QuickAction
          icon="dumbbell"
          label="Workout"
          color={COLORS.primary}
          onPress={() => setView('planner')}
        />
        <QuickAction
          icon="food-apple"
          label="Essen"
          color={COLORS.success}
          onPress={() => setView('nutrition')}
        />
        <QuickAction
          icon="chart-line"
          label="Stats"
          color={COLORS.secondary}
          onPress={() => setView('stats')}
        />
        <QuickAction
          icon="calendar-check"
          label="Planen"
          color="#9B59B6"
          onPress={() => setView('planner')}
        />
      </View>

      {/* Letzte Intensität */}
      {lastWorkoutIntensity && (
        <>
          <Text style={styles.sectionTitle}>Letzte Trainingsintensität</Text>
          <Card>
            <BodyModel muscleIntensity={state.muscleIntensity} size="small" />
            <View style={styles.intensityLegend}>
              <View style={styles.intensityLegendItem}>
                <View style={[styles.intensityDot, { backgroundColor: COLORS.surfaceLight }]} />
                <Text style={styles.intensityLabel}>Wenig</Text>
              </View>
              <View style={styles.intensityLegendItem}>
                <View style={[styles.intensityDot, { backgroundColor: COLORS.primary }]} />
                <Text style={styles.intensityLabel}>Viel</Text>
              </View>
            </View>
          </Card>
        </>
      )}

      {/* Letzte Workouts */}
      <Text style={styles.sectionTitle}>Letzte Workouts</Text>
      {state.history.length === 0 ? (
        <Card style={styles.emptyCard}>
          <MaterialCommunityIcons name="dumbbell" size={40} color={COLORS.surfaceLight} />
          <Text style={styles.emptyText}>Noch keine Workouts absolviert</Text>
          <TouchableOpacity style={styles.emptyButton} onPress={() => setView('planner')}>
            <Text style={styles.emptyButtonText}>Jetzt starten</Text>
          </TouchableOpacity>
        </Card>
      ) : (
        state.history.slice(-3).reverse().map((w, i) => {
          const exerciseCount = Object.keys(w.logs || {}).length;
          const totalVolume = Object.values(w.logs || {}).reduce((acc, sets) => {
            return acc + sets.reduce((setAcc, set) => {
              return setAcc + (parseFloat(set.weight) || 0) * (parseInt(set.reps) || 0);
            }, 0);
          }, 0);

          return (
            <Card key={i} style={styles.workoutCard}>
              <View style={styles.workoutDate}>
                <Text style={styles.workoutDay}>{new Date(w.endTime).getDate()}</Text>
                <Text style={styles.workoutMonth}>
                  {['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][new Date(w.endTime).getMonth()]}
                </Text>
              </View>
              <View style={styles.workoutInfo}>
                <Text style={styles.workoutName}>{w.name}</Text>
                <Text style={styles.workoutMeta}>{exerciseCount} Übungen • {w.duration || 0} min</Text>
              </View>
              <View style={styles.workoutVolume}>
                <Text style={styles.workoutVolumeValue}>{Math.round(totalVolume / 1000)}k</Text>
                <Text style={styles.workoutVolumeLabel}>Vol.</Text>
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greeting: { color: COLORS.textSec, fontSize: 14 },
  username: { color: COLORS.text, fontSize: 26, fontWeight: 'bold' },
  profileBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.surfaceLight
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,107,53,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  streakText: { color: '#FF6B35', fontWeight: '600', fontSize: 12, marginLeft: 4 },

  // Quick Stats
  quickStatsRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  quickStatCard: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  quickStatHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  quickStatLabel: { color: COLORS.textSec, fontSize: 12, textTransform: 'uppercase' },
  quickStatValue: { color: COLORS.text, fontSize: 22, fontWeight: 'bold', marginTop: 8 },
  quickStatUnit: { color: COLORS.textSec, fontSize: 11 },
  bigStatValue: { color: COLORS.success, fontSize: 36, fontWeight: 'bold', marginTop: 4 },
  workoutCount: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 4 },
  workoutCountValue: { color: COLORS.text, fontWeight: 'bold' },
  workoutCountLabel: { color: COLORS.textSec, fontSize: 12 },

  // Macros
  macroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  macroRow: { gap: 12 },
  macroItem: { flexDirection: 'row', alignItems: 'center' },
  macroDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  macroInfo: { width: 80 },
  macroName: { color: COLORS.textSec, fontSize: 12 },
  macroValue: { color: COLORS.text, fontWeight: 'bold' },
  macroBar: { flex: 1, height: 8, backgroundColor: COLORS.surfaceLight, borderRadius: 4, marginLeft: 12, overflow: 'hidden' },
  macroBarFill: { height: '100%', borderRadius: 4 },

  // Section
  sectionTitle: { color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginBottom: 12, marginTop: 16 },
  sectionLink: { color: COLORS.secondary, fontSize: 13, fontWeight: '500' },

  // Warning
  warningCard: { borderLeftWidth: 4, borderLeftColor: COLORS.warning },
  warningContent: { flexDirection: 'row', alignItems: 'center' },
  warningText: { flex: 1, marginLeft: 12 },
  warningTitle: { color: COLORS.text, fontWeight: 'bold' },
  warningSubtitle: { color: COLORS.textSec, fontSize: 12, marginTop: 2 },

  // Suggestion
  suggestionCard: { flexDirection: 'row', alignItems: 'center', borderLeftWidth: 4 },
  suggestionText: { flex: 1, marginLeft: 14 },
  suggestionTitle: { color: COLORS.text, fontSize: 15, fontWeight: 'bold' },
  suggestionSubtitle: { color: COLORS.textSec, fontSize: 13, marginTop: 2 },
  suggestionAction: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center'
  },

  // Quick Actions
  quickActionsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  quickAction: { alignItems: 'center', width: (SCREEN_WIDTH - 70) / 4 },
  quickActionIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6
  },
  quickActionLabel: { color: COLORS.textSec, fontSize: 11, fontWeight: '500' },

  // Intensity Legend
  intensityLegend: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 8 },
  intensityLegendItem: { flexDirection: 'row', alignItems: 'center' },
  intensityDot: { width: 12, height: 12, borderRadius: 6, marginRight: 6 },
  intensityLabel: { color: COLORS.textSec, fontSize: 12 },

  // Empty State
  emptyCard: { alignItems: 'center', paddingVertical: 30 },
  emptyText: { color: COLORS.textSec, marginTop: 12 },
  emptyButton: {
    marginTop: 16,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10
  },
  emptyButtonText: { color: COLORS.bg, fontWeight: 'bold' },

  // Workout Card
  workoutCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  workoutDate: {
    width: 50,
    height: 50,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  workoutDay: { color: COLORS.text, fontSize: 18, fontWeight: 'bold' },
  workoutMonth: { color: COLORS.textSec, fontSize: 10, textTransform: 'uppercase' },
  workoutInfo: { flex: 1, marginHorizontal: 12 },
  workoutName: { color: COLORS.text, fontSize: 15, fontWeight: '600' },
  workoutMeta: { color: COLORS.textSec, fontSize: 12, marginTop: 2 },
  workoutVolume: { alignItems: 'center' },
  workoutVolumeValue: { color: COLORS.primary, fontSize: 18, fontWeight: 'bold' },
  workoutVolumeLabel: { color: COLORS.textSec, fontSize: 10 },
});

export default HomeView;
