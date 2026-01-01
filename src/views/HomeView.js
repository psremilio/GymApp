import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity, Dimensions } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOWS, CHART_COLORS } from '../logic/theme';
import { getSmartSuggestions, calculateDailySummary, analyzeDeficiencies } from '../logic/reducer';
import Card from '../components/Card';
import BodyModel from '../components/BodyModel';
import { ProgressRing } from '../components/WeeklySummaryChart';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Quick Action Button - Minimalistischer
const QuickAction = ({ icon, label, color, onPress }) => (
  <TouchableOpacity style={styles.quickAction} onPress={onPress} activeOpacity={0.7}>
    <View style={[styles.quickActionIcon, { backgroundColor: COLORS.surfaceLight }]}>
      <MaterialCommunityIcons name={icon} size={24} color={color} />
    </View>
    <Text style={styles.quickActionLabel}>{label}</Text>
  </TouchableOpacity>
);

// Streak Badge - Eleganter
const StreakBadge = ({ streak }) => {
  if (streak === 0) return null;

  return (
    <View style={styles.streakBadge}>
      <MaterialCommunityIcons name="fire" size={14} color={COLORS.danger} />
      <Text style={styles.streakText}>{streak}</Text>
    </View>
  );
};

const HomeView = ({ state, dispatch, setView }) => {
  const todaySummary = useMemo(() =>
    calculateDailySummary(state.foodLog), [state.foodLog]);

  const kcalProgress = Math.min(todaySummary.kcal / state.user.goals.kcal, 1);

  const suggestion = useMemo(() =>
    getSmartSuggestions(state.foodLog, state.user.goals, state.foodDB),
    [state.foodLog, state.foodDB]);

  const deficiencyData = useMemo(() =>
    analyzeDeficiencies(state.nutritionHistory, state.user.goals, 7),
    [state.nutritionHistory, state.user.goals]);

  const hasDeficiencies = deficiencyData.deficiencies?.length > 0;
  const lastWorkoutIntensity = Object.keys(state.muscleIntensity).length > 0;

  const streak = useMemo(() => {
    if (!state.history || state.history.length === 0) return 0;

    // Sortiere workouts nach Datum (neueste zuerst)
    const sortedWorkouts = [...state.history].sort((a, b) =>
      new Date(b.endTime || b.date) - new Date(a.endTime || a.date)
    );

    let currentStreak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Helper: Datum auf Mitternacht setzen
    const getDateOnly = (d) => {
      const date = new Date(d);
      date.setHours(0, 0, 0, 0);
      return date;
    };

    // Prüfe ob es heute oder gestern ein Workout gab
    const latestWorkoutDate = getDateOnly(sortedWorkouts[0].endTime || sortedWorkouts[0].date);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Wenn das letzte Workout weder heute noch gestern war, ist der Streak 0
    if (latestWorkoutDate < yesterday) return 0;

    // Berechne Streak
    let checkDate = latestWorkoutDate.getTime() === today.getTime() ? today : yesterday;

    for (let i = 0; i < 365; i++) {
      const hasWorkout = sortedWorkouts.some(w => {
        const workoutDate = getDateOnly(w.endTime || w.date);
        return workoutDate.getTime() === checkDate.getTime();
      });

      if (hasWorkout) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return currentStreak;
  }, [state.history]);

  const prCount = Object.values(state.prs).reduce((acc, pr) =>
    acc + Object.keys(pr.repPRs || {}).length + (pr.maxWeight > 0 ? 1 : 0), 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Guten Tag,</Text>
          <Text style={styles.username}>{state.user.name}</Text>
        </View>
        <View style={styles.headerRight}>
          <StreakBadge streak={streak} />
          <TouchableOpacity onPress={() => setView('settings')} style={styles.profileBtn}>
            <Text style={{ color: COLORS.primary, fontWeight: 'bold', fontSize: 16 }}>
              {state.user.name.charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>
      </View>


      {/* Hero Stats Card */}
      <View style={styles.heroRow}>
        <TouchableOpacity
          style={[styles.heroCard, styles.caloriesCard]}
          activeOpacity={0.9}
          onPress={() => setView('nutrition')}
        >
          <View style={styles.heroHeader}>
            <Text style={styles.heroTitle}>Kalorien</Text>
            <Feather name="activity" size={16} color={COLORS.textSec} />
          </View>
          <View style={styles.ringContainer}>
            <ProgressRing
              value={todaySummary.kcal}
              maxValue={state.user.goals.kcal}
              size={80}
              strokeWidth={8}
              color={COLORS.primary}
            />
            <View style={styles.ringInner}>
              <Text style={styles.ringValue}>{Math.round(Math.max(state.user.goals.kcal - todaySummary.kcal, 0))}</Text>
              <Text style={styles.ringLabel}>übrig</Text>
            </View>
          </View>
          <View style={styles.heroFooter}>
            <Text style={styles.heroFooterText}>{todaySummary.kcal} / {state.user.goals.kcal} kcal</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.rightColumn}>
          <TouchableOpacity
            style={[styles.heroCard, styles.miniCard]}
            onPress={() => setView('stats')}
          >
            <View style={styles.miniCardIcon}>
              <MaterialCommunityIcons name="trophy-outline" size={20} color={COLORS.secondary} />
            </View>
            <Text style={styles.miniCardValue}>{prCount}</Text>
            <Text style={styles.miniCardLabel}>Personal Records</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.heroCard, styles.miniCard]}
            onPress={() => setView('planner')}
          >
            <View style={[styles.miniCardIcon, { backgroundColor: COLORS.surfaceLight }]}>
              <MaterialCommunityIcons name="dumbbell" size={20} color={COLORS.accent} />
            </View>
            <Text style={styles.miniCardValue}>{state.history.length}</Text>
            <Text style={styles.miniCardLabel}>Workouts Done</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Makros Simple Bar */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Deine Ernährung</Text>
        <TouchableOpacity onPress={() => setView('nutrition')}>
          <Text style={styles.sectionLink}>Details</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.macroContainer}>
        {['p', 'c', 'f'].map((macro) => {
          // Mapping short keys to full names and colors
          const map = {
            p: { label: 'Protein', color: CHART_COLORS.p, goal: state.user.goals.p },
            c: { label: 'Carbs', color: CHART_COLORS.c, goal: state.user.goals.c },
            f: { label: 'Fett', color: CHART_COLORS.f, goal: state.user.goals.f }
          };
          const item = map[macro];
          const current = todaySummary[macro];
          const percent = Math.min((current / item.goal) * 100, 100);

          return (
            <View key={macro} style={styles.macroRow}>
              <View style={styles.macroInfo}>
                <Text style={styles.macroLabel}>{item.label}</Text>
                <Text style={styles.macroValue}>{Math.round(current)}<Text style={styles.macroGoal}>/{item.goal}g</Text></Text>
              </View>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${percent}%`, backgroundColor: item.color }]} />
              </View>
            </View>
          );
        })}
      </View>

      {/* Smart Suggestions */}
      {suggestion.food && (
        <TouchableOpacity
          style={styles.aiCard}
          onPress={() => dispatch({ type: 'ADD_FOOD', payload: suggestion.food })}
        >
          <View style={[styles.aiIcon, { backgroundColor: `${suggestion.color}20` }]}>
            <MaterialCommunityIcons name="robot" size={24} color={suggestion.color} />
          </View>
          <View style={styles.aiContent}>
            <Text style={styles.aiTitle}>Smart Coach Empfehlung</Text>
            <Text style={styles.aiText}>{suggestion.text}</Text>
          </View>
          <Feather name="plus-circle" size={24} color={COLORS.textSec} />
        </TouchableOpacity>
      )}

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionGrid}>
        <QuickAction icon="plus" label="Loggen" color={COLORS.primary} onPress={() => setView('nutrition')} />
        <QuickAction icon="dumbbell" label="Starten" color={COLORS.secondary} onPress={() => setView('planner')} />
        <QuickAction icon="chart-bar" label="Analyse" color={COLORS.accent} onPress={() => setView('stats')} />
        <QuickAction icon="calendar" label="Planen" color={COLORS.success} onPress={() => setView('planner')} />
      </View>

      {/* Recent Workouts */}
      <Text style={styles.sectionTitle}>Letzte Aktivität</Text>
      {state.history.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="timer-sand-empty" size={32} color={COLORS.textSec} />
          <Text style={styles.emptyStateText}>Noch keine Historie.</Text>
        </View>
      ) : (
        state.history.slice(-3).reverse().map((w, i) => (
          <View key={i} style={styles.historyItem}>
            <View style={styles.historyIcon}>
              <MaterialCommunityIcons name="check" size={16} color={COLORS.bg} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.historyTitle}>{w.name}</Text>
              <Text style={styles.historySubtitle}>{new Date(w.endTime).toLocaleDateString()} • {w.duration || 45} min</Text>
            </View>
            <Text style={styles.historyVolume}>{Object.keys(w.logs || {}).length} Übungen</Text>
          </View>
        ))
      )}

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    padding: SPACING.m,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.l,
    marginTop: SPACING.s,
  },
  greeting: {
    color: COLORS.textSec,
    fontSize: 14,
    fontFamily: 'System',
  },
  username: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.m,
  },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    gap: 4,
  },
  streakText: {
    color: COLORS.text,
    fontWeight: 'bold',
    fontSize: 12,
  },

  // Hero Section
  heroRow: {
    flexDirection: 'row',
    gap: SPACING.m,
    height: 180,
    marginBottom: SPACING.l,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.l,
    padding: SPACING.m,
    ...SHADOWS.small,
  },
  caloriesCard: {
    flex: 1.2,
    justifyContent: 'space-between',
  },
  rightColumn: {
    flex: 0.8,
    gap: SPACING.m,
  },
  miniCard: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },

  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  heroTitle: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
    position: 'relative',
  },
  ringInner: {
    position: 'absolute',
    alignItems: 'center',
  },
  ringValue: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
  ringLabel: {
    color: COLORS.textSec,
    fontSize: 10,
  },
  heroFooter: {
    alignItems: 'center',
  },
  heroFooterText: {
    color: COLORS.textSec,
    fontSize: 11,
  },

  miniCardIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  miniCardValue: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: 'bold',
  },
  miniCardLabel: {
    color: COLORS.textSec,
    fontSize: 11,
  },

  // Macros
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: SPACING.s,
  },
  sectionLink: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  macroContainer: {
    backgroundColor: COLORS.surface,
    padding: SPACING.m,
    borderRadius: RADIUS.l,
    gap: SPACING.m,
    marginBottom: SPACING.l,
  },
  macroRow: {
    gap: 6,
  },
  macroInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroLabel: {
    color: COLORS.textSec,
    fontSize: 12,
  },
  macroValue: {
    color: COLORS.text,
    fontWeight: '600',
    fontSize: 12,
  },
  macroGoal: {
    color: COLORS.textSec,
    fontWeight: '400',
  },
  progressBarBg: {
    height: 6,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },

  // AI Card
  aiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.m,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: 'rgba(212, 255, 0, 0.1)', // Primary transparent
    marginBottom: SPACING.l,
    gap: SPACING.m,
  },
  aiIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiContent: {
    flex: 1,
  },
  aiTitle: {
    color: COLORS.primary, // Using primary color for AI title
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  aiText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 18,
  },

  // Quick Actions
  actionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: SPACING.m,
  },
  quickAction: {
    alignItems: 'center',
    gap: 8,
    width: (SCREEN_WIDTH - SPACING.m * 2) / 4,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionLabel: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '500',
  },

  // History
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.m,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
    gap: SPACING.m,
  },
  historyIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTitle: {
    color: COLORS.text,
    fontWeight: '600',
    fontSize: 14,
  },
  historySubtitle: {
    color: COLORS.textSec,
    fontSize: 12,
    marginTop: 2,
  },
  historyVolume: {
    color: COLORS.textSec,
    fontSize: 12,
  },
  emptyState: {
    alignItems: 'center',
    padding: SPACING.xl,
    gap: SPACING.s,
  },
  emptyStateText: {
    color: COLORS.textSec,
  }
});

export default HomeView;
